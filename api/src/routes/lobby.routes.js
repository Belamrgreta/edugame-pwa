import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

const memoryLobby = new Map(); // roomCode -> Map(key -> peserta)
const memorySessionState = new Map(); // roomCode -> { status, countdownStartedAt, startedAt, finishedAt }

function getPool() {
  if (!db) return null;
  if (typeof db.query === "function") return db;
  if (db.pool && typeof db.pool.query === "function") return db.pool;
  return null;
}

function getRoomMap(roomCode) {
  if (!memoryLobby.has(roomCode)) memoryLobby.set(roomCode, new Map());
  return memoryLobby.get(roomCode);
}

// POST /api/lobby/join
router.post("/lobby/join", async (req, res) => {
  const room = String(req.body?.room || "")
    .trim()
    .toUpperCase();
  const nama = String(req.body?.nama || "").trim();
  const kelas = String(req.body?.kelas || "-").trim();
  const tim = ["Merah", "Biru", "Solo"].includes(req.body?.tim)
    ? req.body.tim
    : "Solo";

  if (!room || !nama) {
    return res.status(400).json({ message: "Kode room dan nama wajib diisi." });
  }

  const now = Date.now();
  const key = nama.toLowerCase();
  const roomMap = getRoomMap(room);
  const existing = roomMap.get(key);

  if (existing && existing.status === "Dikeluarkan") {
    return res
      .status(403)
      .json({ message: "Kamu dikeluarkan dari ruang tunggu oleh guru." });
  }

  const peserta = {
    id:
      existing?.id ||
      `${room}-${now}-${Math.random().toString(36).slice(2, 6)}`,
    room,
    nama,
    kelas,
    tim,
    status: "Siap",
    skor: existing?.skor ?? 0,
    petakDirebut: existing?.petakDirebut ?? 0,
    joinedAt: existing?.joinedAt || now,
    lastSeen: now,
  };

  roomMap.set(key, peserta);

  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO lobby_peserta
          (room_code, nama, kelas, tim, status, skor, petak_direbut, last_seen)
         VALUES (?, ?, ?, ?, 'Siap', ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           kelas = VALUES(kelas),
           tim = VALUES(tim),
           status = IF(status = 'Dikeluarkan', 'Dikeluarkan', 'Siap'),
           last_seen = VALUES(last_seen)`,
        [room, nama, kelas, tim, peserta.skor, peserta.petakDirebut, now],
      );
    } catch {
      // Fallback ke memory jika tabel belum ada
    }
  }

  const sessionState = memorySessionState.get(room) || {
    status: "Terjadwal",
    countdownStartedAt: null,
    startedAt: null,
  };

  return res.json({ data: peserta, sessionState });
});

// POST /api/lobby/heartbeat
router.post("/lobby/heartbeat", async (req, res) => {
  const room = String(req.body?.room || "")
    .trim()
    .toUpperCase();
  const nama = String(req.body?.nama || "").trim();
  if (!room || !nama) {
    return res.status(400).json({ message: "Kode room dan nama wajib diisi." });
  }

  const now = Date.now();
  const key = nama.toLowerCase();
  const roomMap = getRoomMap(room);
  const peserta = roomMap.get(key);

  if (peserta && peserta.status === "Dikeluarkan") {
    return res
      .status(403)
      .json({ kicked: true, message: "Dikeluarkan oleh guru" });
  }

  const updated = peserta
    ? {
        ...peserta,
        status: peserta.status === "Terputus" ? "Siap" : peserta.status,
        lastSeen: now,
      }
    : {
        id: `${room}-${now}`,
        room,
        nama,
        kelas: "-",
        tim: "Solo",
        status: "Siap",
        skor: 0,
        petakDirebut: 0,
        joinedAt: now,
        lastSeen: now,
      };

  roomMap.set(key, updated);

  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        `UPDATE lobby_peserta
         SET last_seen = ?, status = IF(status = 'Terputus', 'Siap', status)
         WHERE room_code = ? AND nama = ? AND status <> 'Dikeluarkan'`,
        [now, room, nama],
      );
    } catch {
      // Fallback memory
    }
  }

  return res.json({
    ok: true,
    sessionState: memorySessionState.get(room) || {
      status: "Terjadwal",
      countdownStartedAt: null,
    },
  });
});

// GET /api/lobby/:room
router.get("/lobby/:room", async (req, res) => {
  const room = String(req.params.room || "")
    .trim()
    .toUpperCase();
  const now = Date.now();
  const roomMap = getRoomMap(room);

  let pesertaList = Array.from(roomMap.values()).map((p) => {
    const isDisconnected =
      p.status !== "Dikeluarkan" &&
      p.status !== "Selesai" &&
      now - Number(p.lastSeen || 0) > 15000;
    return {
      ...p,
      status: isDisconnected ? "Terputus" : p.status,
    };
  });

  const pool = getPool();
  if (pool && pesertaList.length === 0) {
    try {
      const [rows] = await pool.query(
        "SELECT * FROM lobby_peserta WHERE room_code = ? ORDER BY id ASC",
        [room],
      );
      if (Array.isArray(rows) && rows.length > 0) {
        pesertaList = rows.map((r) => {
          const isDisconnected =
            r.status !== "Dikeluarkan" &&
            r.status !== "Selesai" &&
            now - Number(r.last_seen || 0) > 15000;
          return {
            id: r.id,
            room: r.room_code,
            nama: r.nama,
            kelas: r.kelas,
            tim: r.tim,
            status: isDisconnected ? "Terputus" : r.status,
            skor: Number(r.skor || 0),
            petakDirebut: Number(r.petak_direbut || 0),
            lastSeen: Number(r.last_seen || now),
          };
        });
      }
    } catch {
      // Fallback memory
    }
  }

  let sessionState = memorySessionState.get(room);
  if (!sessionState && pool) {
    try {
      const [sesiRows] = await pool.query(
        "SELECT status FROM sesi_game WHERE kode_room = ? LIMIT 1",
        [room],
      );
      if (sesiRows?.[0]) {
        sessionState = {
          status: sesiRows[0].status,
          countdownStartedAt: null,
          startedAt: null,
        };
      }
    } catch {
      // Fallback memory
    }
  }

  return res.json({
    data: pesertaList,
    sessionState: sessionState || {
      status: "Terjadwal",
      countdownStartedAt: null,
      startedAt: null,
    },
  });
});

// POST /api/lobby/:room/kick
router.post("/lobby/:room/kick", async (req, res) => {
  const room = String(req.params.room || "")
    .trim()
    .toUpperCase();
  const nama = String(req.body?.nama || "").trim();
  if (!room || !nama) {
    return res.status(400).json({ message: "Room dan nama wajib diisi." });
  }

  const key = nama.toLowerCase();
  const roomMap = getRoomMap(room);
  const existing = roomMap.get(key) || {
    id: `${room}-${Date.now()}`,
    room,
    nama,
    kelas: "-",
    tim: "Solo",
    skor: 0,
    petakDirebut: 0,
    lastSeen: Date.now(),
  };

  const kicked = { ...existing, status: "Dikeluarkan" };
  roomMap.set(key, kicked);

  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        "UPDATE lobby_peserta SET status = 'Dikeluarkan' WHERE room_code = ? AND nama = ?",
        [room, nama],
      );
    } catch {
      // Fallback memory
    }
  }

  return res.json({ message: "Peserta dikeluarkan", data: kicked });
});

// POST /api/sesi/:room/start-countdown
router.post("/sesi/:room/start-countdown", async (req, res) => {
  const room = String(req.params.room || "")
    .trim()
    .toUpperCase();
  const countdownStartedAt = Date.now();
  const state = {
    status: "Berlangsung",
    countdownStartedAt,
    startedAt: new Date(countdownStartedAt).toISOString(),
  };
  memorySessionState.set(room, state);

  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        "UPDATE sesi_game SET status = 'Berlangsung' WHERE kode_room = ?",
        [room],
      );
    } catch {
      // Fallback memory
    }
  }

  return res.json({ data: state });
});

// POST /api/sesi/:room/finish
router.post("/sesi/:room/finish", async (req, res) => {
  const room = String(req.params.room || "")
    .trim()
    .toUpperCase();
  const state = {
    status: "Selesai",
    countdownStartedAt: null,
    finishedAt: new Date().toISOString(),
  };
  memorySessionState.set(room, state);

  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        "UPDATE sesi_game SET status = 'Selesai' WHERE kode_room = ?",
        [room],
      );
    } catch {
      // Fallback memory
    }
  }

  return res.json({ data: state });
});

// POST /api/speed-clash/submit
router.post("/speed-clash/submit", async (req, res) => {
  const room = String(req.body?.room || "")
    .trim()
    .toUpperCase();
  const nama = String(req.body?.nama || "").trim();
  const skor = Number(req.body?.skor || 0);
  const petakDirebut = Number(req.body?.petakDirebut || 0);
  const tim = ["Merah", "Biru", "Solo"].includes(req.body?.tim)
    ? req.body.tim
    : "Solo";
  const judul = String(req.body?.kuis || "Speed Clash — Rebut Sawah");

  if (!room || !nama) {
    return res.status(400).json({ message: "Room dan nama wajib diisi." });
  }

  const roomMap = getRoomMap(room);
  const key = nama.toLowerCase();
  const current = roomMap.get(key) || {
    id: `${room}-${Date.now()}`,
    room,
    nama,
    kelas: req.body?.kelas || "-",
    tim,
    joinedAt: Date.now(),
  };

  const updated = {
    ...current,
    tim,
    status: "Selesai",
    skor: Math.max(Number(current.skor || 0), skor),
    petakDirebut: Math.max(Number(current.petakDirebut || 0), petakDirebut),
    lastSeen: Date.now(),
  };
  roomMap.set(key, updated);

  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        `UPDATE lobby_peserta
         SET status = 'Selesai', skor = GREATEST(skor, ?), petak_direbut = GREATEST(petak_direbut, ?), last_seen = ?
         WHERE room_code = ? AND nama = ?`,
        [updated.skor, updated.petakDirebut, updated.lastSeen, room, nama],
      );

      const pesertaArr = Array.from(roomMap.values());
      const pesertaCount = pesertaArr.length || 1;
      const rataRata = Math.round(
        pesertaArr.reduce((acc, item) => acc + Number(item.skor || 0), 0) /
          pesertaCount,
      );

      const [sesiRows] = await pool.query(
        "SELECT * FROM sesi_game WHERE kode_room = ? LIMIT 1",
        [room],
      );
      if (sesiRows?.[0]) {
        const s = sesiRows[0];
        const [lapRows] = await pool.query(
          "SELECT id FROM laporan_sesi WHERE sesi_id = ? LIMIT 1",
          [s.id],
        );
        if (lapRows?.[0]) {
          await pool.query(
            "UPDATE laporan_sesi SET peserta = ?, rata_rata_skor = ? WHERE id = ?",
            [pesertaCount, rataRata, lapRows[0].id],
          );
        } else {
          await pool.query(
            `INSERT INTO laporan_sesi
              (sesi_id, judul, bab, mode, template, kelas, jadwal, status, peserta, rata_rata_skor)
             VALUES (?, ?, ?, 'Speed Clash', 'Rebut Sawah', ?, ?, ?, ?, ?)`,
            [
              s.id,
              judul,
              s.bab || "Bab Umum",
              s.kelas || "XI IPA 1",
              s.jadwal || "Belum dijadwalkan",
              s.status || "Berlangsung",
              pesertaCount,
              rataRata,
            ],
          );
        }
      }
    } catch {
      // Fallback memory
    }
  }

  return res.status(201).json({ data: updated });
});

export default router;
