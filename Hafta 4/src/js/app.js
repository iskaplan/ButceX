// 1. LOCALSTORAGE VERİ YÖNETİMİ

function verileriGetir() {
    const kayitli = localStorage.getItem("butcex_verileri");
    if (kayitli) {
        return JSON.parse(kayitli);
    } else {
        const varsayilanVeri = {
            aktifCuzdanId: "cuzdan_1",
            cuzdanlar: [
                { id: "cuzdan_1", ad: "Nakit Cüzdan", baslangicBakiye: 3500 },
                { id: "cuzdan_2", ad: "Banka Hesabı", baslangicBakiye: 7000 }
            ]
        };
        verileriKaydet(varsayilanVeri);
        return varsayilanVeri;
    }
}

function verileriKaydet(veri) {
    localStorage.setItem("butcex_verileri", JSON.stringify(veri));
}

// 2. ORTAK EKRAN GÜNCELLEME (TÜM SAYFALARDA ÇALIŞIR)

function ekraniGuncelle() {
    const veri = verileriGetir();
    const listeAlani = document.getElementById("sidebar-cuzdan-listesi");
    const aktifCuzdan = veri.cuzdanlar.find(c => c.id === veri.aktifCuzdanId);

    // Sol Paneldeki Cüzdan Listesini Güncelle (Silme Butonu Dahil)
    if (listeAlani) {
        listeAlani.innerHTML = "";
        veri.cuzdanlar.forEach(cuzdan => {
            const aktifClass = (cuzdan.id === veri.aktifCuzdanId) ? "active" : "";

            listeAlani.innerHTML += `
                <div class="cuzdan-item ${aktifClass}" onclick="cuzdanSec('${cuzdan.id}')">
                    <span>💳 ${cuzdan.ad}</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <strong>${cuzdan.baslangicBakiye} $</strong>
                        <button onclick="cuzdanSil(event, '${cuzdan.id}')" title="Cüzdanı Sil" 
                                style="background: none; border: none; color: #dc2626; cursor: pointer; font-weight: bold;">
                            ✕
                        </button>
                    </div>
                </div>
            `;
        });
    }

    // Eğer "Bütçe Ekle" sayfasındaysak form üstündeki seçili cüzdan yazısını güncelle
    const formCuzdanBilgi = document.getElementById("form-secili-cuzdan");
    if (formCuzdanBilgi && aktifCuzdan) {
        formCuzdanBilgi.textContent = aktifCuzdan.ad;
    }

    // Eğer "Bütçeler" sayfasındaysak özet kartlarını cüzdan bakiyelerine göre güncelle
    if (document.getElementById("genel-bakiye")) {
        butcelerSayfasiniDoldur(veri, aktifCuzdan);
    }
}

function butcelerSayfasiniDoldur(veri, aktifCuzdan) {
    let genelBakiye = 0;

    veri.cuzdanlar.forEach(cuzdan => {
        genelBakiye += cuzdan.baslangicBakiye;
    });

    document.getElementById("genel-gelir").textContent = "+" + genelBakiye + " $";
    document.getElementById("genel-gider").textContent = "- 0 $";
    document.getElementById("genel-bakiye").textContent = genelBakiye + " $";

    // Seçili Cüzdan Detayları
    if (aktifCuzdan) {
        document.getElementById("secili-cuzdan-baslik").textContent = aktifCuzdan.ad;
        document.getElementById("cuzdan-gelir").textContent = "+" + aktifCuzdan.baslangicBakiye + " $";
        document.getElementById("cuzdan-gider").textContent = "- 0 $";
        document.getElementById("cuzdan-bakiye").textContent = aktifCuzdan.baslangicBakiye + " $";

        const tbody = document.getElementById("secili-cuzdan-islemler");
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #94a3b8;">Bu cüzdana ait henüz işlem bulunmuyor.</td></tr>`;
        }
    }
}

// 3. CÜZDAN SEÇME, SİLME VE EKLEME

function cuzdanSec(id) {
    const veri = verileriGetir();
    veri.aktifCuzdanId = id;
    verileriKaydet(veri);
    ekraniGuncelle();
}

function cuzdanSil(event, id) {
    event.stopPropagation(); // Cüzdan seçme olayının tetiklenmesini engeller

    const veri = verileriGetir();

    if (veri.cuzdanlar.length <= 1) {
        alert("Sistemde en az bir cüzdan bulunmalıdır!");
        return;
    }

    if (!confirm("Bu cüzdanı silmek istediğinize emin misiniz?")) return;

    // Cüzdanı diziden çıkar
    veri.cuzdanlar = veri.cuzdanlar.filter(c => c.id !== id);

    // Silinen cüzdan aktif cüzdan ise kalan ilk cüzdanı aktif yap
    if (veri.aktifCuzdanId === id) {
        veri.aktifCuzdanId = veri.cuzdanlar[0].id;
    }

    verileriKaydet(veri);
    ekraniGuncelle();
}

// Yeni Cüzdan Formu (butceler.html)
const cuzdanForm = document.getElementById("cuzdan-ekle-form");
if (cuzdanForm) {
    cuzdanForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const ad = document.getElementById("yeni-cuzdan-adi").value.trim();
        const bakiye = parseFloat(document.getElementById("yeni-cuzdan-bakiye").value) || 0;
        if (!ad) return;

        const veri = verileriGetir();
        const yeniCuzdan = { id: "cuzdan_" + Date.now(), ad: ad, baslangicBakiye: bakiye };

        veri.cuzdanlar.push(yeniCuzdan);
        veri.aktifCuzdanId = yeniCuzdan.id;
        verileriKaydet(veri);
        ekraniGuncelle();
        cuzdanForm.reset();
    });
}

document.addEventListener("DOMContentLoaded", ekraniGuncelle);