import { dummyKuis } from "../data/dummy";

const BASE = import.meta.env.VITE_API_URL;

const PAKAI_DUMMY = true;

async function panggil(url, opsi = {}) {
  const res = await fetch(`${BASE}/api${url}`, {
    ...opsi,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      ...opsi.headers,
    },
  });

  const json = await res.json();

  if (!res.ok) {
    throw new Error(json.pesan);
  }

  return json.data;
}

export async function ambilDaftarKuis() {
  if (PAKAI_DUMMY) {
    return dummyKuis;
  }

  return panggil("/kuis");
}

export async function simpanSoal(soal) {
  return panggil("/soal", {
    method: "POST",
    body: JSON.stringify(soal),
  });
}
