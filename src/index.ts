import * as readline from "readline/promises"; // modul input terminal (Node 17+)

// ============================================================
// BAGIAN GALANG: STRUKTUR DATA, FUNGSI BANTU, CREATE, MENU UTAMA
// ============================================================

// Tipe ukuran pakaian yang diperbolehkan
type Ukuran = "S" | "M" | "L" | "XL" | "XXL";

// Struktur data satu barang (entitas Barang dan Stok)
interface Barang {
  id: number; // id unik
  nama: string; // nama pakaian
  harga: number; // harga satuan
  stok: Record<Ukuran, number>; // stok untuk tiap ukuran
}

// Hasil perhitungan satu transaksi (dipakai bagian Wina dan Suci)
interface HasilHitung {
  subtotal: number;
  persenDiskon: number;
  nominalDiskon: number;
  totalBayar: number;
}

// Daftar ukuran sebagai nilai tetap
const daftarUkuran: Ukuran[] = ["S", "M", "L", "XL", "XXL"];

// Data awal (seed) disimpan di dalam memori menggunakan array
const dataBarang: Barang[] = [
  { id: 1, nama: "Kaos", harga: 50000, stok: { S: 10, M: 12, L: 8, XL: 5, XXL: 2 } },
  { id: 2, nama: "Kemeja Panjang", harga: 120000, stok: { S: 6, M: 8, L: 7, XL: 4, XXL: 1 } },
  { id: 3, nama: "Kemeja Pendek", harga: 95000, stok: { S: 5, M: 9, L: 6, XL: 3, XXL: 2 } },
  { id: 4, nama: "Celana", harga: 150000, stok: { S: 4, M: 10, L: 9, XL: 6, XXL: 3 } },
  { id: 5, nama: "Celana Pendek", harga: 70000, stok: { S: 7, M: 11, L: 8, XL: 4, XXL: 2 } },
];

// Objek untuk membaca input dari terminal
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Menampilkan pertanyaan dan mengembalikan jawaban tanpa spasi di tepi
async function tanya(pesan: string): Promise<string> {
  const jawaban: string = await rl.question(pesan);
  return jawaban.trim();
}

// Mengubah angka menjadi format Rupiah, contoh: Rp50.000
function formatRupiah(angka: number): string {
  return "Rp" + angka.toLocaleString("id-ID");
}

// Memeriksa apakah teks berisi angka yang valid (tidak kosong dan bukan NaN)
function angkaValid(teks: string): boolean {
  return teks !== "" && !Number.isNaN(Number(teks));
}

// Membuat id baru yang unik: id terbesar saat ini ditambah 1
function buatIdBaru(): number {
  let idTerbesar = 0;
  for (const b of dataBarang) {
    if (b.id > idTerbesar) {
      idTerbesar = b.id; // simpan id terbesar
    }
  }
  return idTerbesar + 1;
}

// FITUR CREATE: menambah barang baru dengan validasi input
async function tambahData(): Promise<void> {
  console.log("\n=== TAMBAH BARANG ===");

  // Nama tidak boleh kosong, ulangi sampai terisi
  let nama = "";
  while (nama === "") {
    nama = await tanya("Nama barang: ");
    if (nama === "") {
      console.log("Nama tidak boleh kosong.");
    }
  }

  // Harga harus angka valid dan lebih dari 0
  let harga = 0;
  while (harga <= 0) {
    const teksHarga = await tanya("Harga satuan: ");
    if (!angkaValid(teksHarga) || Number(teksHarga) <= 0) {
      console.log("Harga tidak valid. Masukkan angka lebih dari 0.");
    } else {
      harga = Number(teksHarga);
    }
  }

  // Stok tiap ukuran harus bilangan bulat tidak negatif
  const stok: Record<Ukuran, number> = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
  for (const u of daftarUkuran) {
    let valid = false;
    while (!valid) {
      const teksStok = await tanya(`Stok ukuran ${u}: `);
      const angkaStok = Number(teksStok);
      if (angkaValid(teksStok) && Number.isInteger(angkaStok) && angkaStok >= 0) {
        stok[u] = angkaStok;
        valid = true; // input benar, lanjut ukuran berikutnya
      } else {
        console.log("Stok harus bilangan bulat dan tidak negatif.");
      }
    }
  }

  // Simpan barang baru ke array dengan push
  const barangBaru: Barang = { id: buatIdBaru(), nama, harga, stok };
  dataBarang.push(barangBaru);
  console.log(`Barang "${nama}" berhasil ditambahkan dengan ID ${barangBaru.id}.`);
}

// Menampilkan pilihan menu utama (void: tanpa return)
function tampilMenu(): void {
  console.log("\n===== KASIR TOKO BAJU =====");
  console.log("1. Transaksi");
  console.log("2. Tambah barang");
  console.log("3. Lihat barang");
  console.log("4. Ubah barang");
  console.log("5. Hapus barang");
  console.log("6. Cari barang");
  console.log("0. Keluar");
}

// MENU UTAMA: perulangan menu sampai pengguna memilih keluar
async function menuUtama(): Promise<void> {
  let berjalan = true; // penanda perulangan menu masih berjalan

  while (berjalan) {
    tampilMenu();
    const pilihan = await tanya("Pilih menu: ");

    // switch memilih fitur sesuai pilihan pengguna
    switch (pilihan) {
      case "1":
        await transaksiPenjualan();
        break;
      case "2":
        await tambahData();
        break;
      case "3":
        await menuRead();
        break;
      case "4":
        await ubahData();
        break;
      case "5":
        await hapusData();
        break;
      case "6":
        await cariData();
        break;
      case "0":
        console.log("Terima kasih, sampai jumpa!");
        berjalan = false; // hentikan perulangan menu
        break;
      default:
        console.log("Menu tidak valid. Pilih angka 0 sampai 6.");
        break;
    }
  }

  rl.close(); // tutup input setelah keluar dari menu
}

// Menentukan persentase diskon dari total belanja (rantai if / else if / else)
function tentukanDiskon(totalBelanja: number): number {
  let persen: number; // let: nilainya berubah sesuai kondisi

  if (totalBelanja >= 1000000) {
    persen = 20; // belanja 1 juta ke atas
  } else if (totalBelanja >= 500000) {
    persen = 15; // belanja 500 ribu ke atas
  } else if (totalBelanja >= 250000) {
    persen = 10; // belanja 250 ribu ke atas
  } else if (totalBelanja >= 100000) {
    persen = 5; // belanja 100 ribu ke atas
  } else {
    persen = 0; // tidak mendapat diskon
  }

  return persen;
}

// Menghitung subtotal, diskon, dan total bayar (mengembalikan nilai hasil hitung)
function hitungTotal(harga: number, jumlah: number): HasilHitung {
  let subtotal = harga;
  subtotal *= jumlah; // compound: harga dikali jumlah

  const persenDiskon: number = tentukanDiskon(subtotal); // persen diskon dari total belanja

  let nominalDiskon = subtotal;
  nominalDiskon *= persenDiskon; // compound: kali persen
  nominalDiskon /= 100; // compound: bagi 100 menjadi nominal
  nominalDiskon -= nominalDiskon % 100; // bulatkan ke bawah ke ratusan (operator sisa bagi)

  let totalBayar = subtotal;
  totalBayar -= nominalDiskon; // compound: total setelah diskon

  return { subtotal, persenDiskon, nominalDiskon, totalBayar };
}

// Menjumlahkan seluruh stok satu barang dengan perulangan while
function hitungTotalStok(barang: Barang): number {
  let total = 0;
  let i = 0;
  while (i < daftarUkuran.length) {
    total += barang.stok[daftarUkuran[i]!]; // tambahkan stok tiap ukuran
    i++;
  }
  return total;
}
