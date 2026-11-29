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
            ],
            islemler: []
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

    // Sol Paneldeki Cüzdan Listesini Güncelle
    if (listeAlani) {
        listeAlani.innerHTML = "";
        veri.cuzdanlar.forEach(cuzdan => {
            const guncelBakiye = cuzdanBakiyeHesapla(veri, cuzdan);
            const aktifClass = (cuzdan.id === veri.aktifCuzdanId) ? "active" : "";

            listeAlani.innerHTML += `
                <div class="cuzdan-item ${aktifClass}" onclick="cuzdanSec('${cuzdan.id}')">
                    <span>💳 ${cuzdan.ad}</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <strong>${guncelBakiye} $</strong>
                        <button onclick="cuzdanSil(event, '${cuzdan.id}')" title="Cüzdanı Sil" 
                                style="background: none; border: none; color: #dc2626; cursor: pointer; font-weight: bold;">
                            ✕
                        </button>
                    </div>
                </div>
            `;
        });
    }

    // "Bütçe Ekle" sayfasındaki seçili cüzdan bilgisini güncelle
    const formCuzdanBilgi = document.getElementById("form-secili-cuzdan");
    if (formCuzdanBilgi && aktifCuzdan) {
        formCuzdanBilgi.textContent = aktifCuzdan.ad;
    }

    // "Bütçeler" sayfasındaki kartları ve tabloyu güncelle
    if (document.getElementById("genel-bakiye")) {
        butcelerSayfasiniDoldur(veri, aktifCuzdan);
    }
}

function cuzdanBakiyeHesapla(veri, cuzdan) {
    let toplam = cuzdan.baslangicBakiye;
    veri.islemler.forEach(islem => {
        if (islem.cuzdanId === cuzdan.id) {
            if (islem.tip === "gelir") toplam += islem.miktar;
            else toplam -= islem.miktar;
        }
    });
    return toplam;
}

function butcelerSayfasiniDoldur(veri, aktifCuzdan) {
    let genelGelir = 0;
    let genelGider = 0;
    let genelBakiye = 0;

    veri.cuzdanlar.forEach(cuzdan => {
        genelGelir += cuzdan.baslangicBakiye;
        genelBakiye += cuzdanBakiyeHesapla(veri, cuzdan);
    });

    veri.islemler.forEach(islem => {
        if (islem.tip === "gelir") genelGelir += islem.miktar;
        else genelGider += islem.miktar;
    });

    document.getElementById("genel-gelir").textContent = "+" + genelGelir + " $";
    document.getElementById("genel-gider").textContent = "-" + genelGider + " $";
    document.getElementById("genel-bakiye").textContent = genelBakiye + " $";

    // Seçili Cüzdan Detayları
    if (aktifCuzdan) {
        let cGelir = aktifCuzdan.baslangicBakiye;
        let cGider = 0;
        const cIslemler = veri.islemler.filter(i => i.cuzdanId === aktifCuzdan.id);

        cIslemler.forEach(i => {
            if (i.tip === "gelir") cGelir += i.miktar;
            else cGider += i.miktar;
        });

        document.getElementById("secili-cuzdan-baslik").textContent = aktifCuzdan.ad;
        document.getElementById("cuzdan-gelir").textContent = "+" + cGelir + " $";
        document.getElementById("cuzdan-gider").textContent = "-" + cGider + " $";
        document.getElementById("cuzdan-bakiye").textContent = (cGelir - cGider) + " $";

        // FİLTRELEME VE İŞLEM TABLOSU
        const filtreEl = document.getElementById("islem-filtre");
        const seciliFiltre = filtreEl ? filtreEl.value : "hepsi";

        let filtrelenmisIslemler = cIslemler;

        if (seciliFiltre === "gelir") {
            filtrelenmisIslemler = cIslemler.filter(i => i.tip === "gelir");
        } else if (seciliFiltre === "gider") {
            filtrelenmisIslemler = cIslemler.filter(i => i.tip === "gider");
        } else if (seciliFiltre !== "hepsi") {
            filtrelenmisIslemler = cIslemler.filter(i => i.kategori.toLowerCase() === seciliFiltre);
        }

        const siralaEl = document.getElementById("islem-sirala");
        const seciliSiralama = siralaEl ? siralaEl.value : "varsayilan";

        if (seciliSiralama === "tarih-eski") {
            filtrelenmisIslemler.sort((a, b) => new Date(a.tarih) - new Date(b.tarih));
        } else if (seciliSiralama === "miktar-buyuk") {
            filtrelenmisIslemler.sort((a, b) => b.miktar - a.miktar);
        } else if (seciliSiralama === "miktar-kucuk") {
            filtrelenmisIslemler.sort((a, b) => a.miktar - b.miktar);
        } else {
            // Varsayılan ve "Tarih (Yeniden Eskiye)" seçiliyken tüm listeyi yeniden eskiye dizer
            filtrelenmisIslemler.sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
        }

        const tbody = document.getElementById("secili-cuzdan-islemler");

        tbody.innerHTML = "";

        if (filtrelenmisIslemler.length === 0) {
            const bosMesaj = (cIslemler.length === 0)
                ? "Bu cüzdana ait henüz işlem bulunmuyor."
                : "Seçilen filtreye uygun işlem bulunamadı.";
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #94a3b8;">${bosMesaj}</td></tr>`;
        } else {
            filtrelenmisIslemler.forEach(islem => {
                const isaret = islem.tip === "gelir" ? "+" : "-";
                const renkClass = islem.tip === "gelir" ? "gelir-yazi" : "gider-yazi";
                const rozetClass = islem.tip === "gelir" ? "badge-gelir" : "badge-gider";
                const aciklamaMetni = islem.aciklama ? islem.aciklama : "-";

                tbody.innerHTML += `
                    <tr>
                        <td>${islem.tarih}</td>
                        <td class="tablo-metin-kisalt" title="${islem.ad}"><strong>${islem.ad}</strong></td>
                        <td class="tablo-metin-kisalt" title="${aciklamaMetni}" style="color: var(--text-muted);">${aciklamaMetni}</td>
                        <td><span class="badge ${rozetClass}">${islem.kategori}</span></td>
                        <td class="${renkClass}">${isaret}${islem.miktar} $</td>
                        <td>
                            <button type="button" class="btn-islem-sil" onclick="islemSil('${islem.id}')" title="İşlemi Sil">✕</button>
                        </td>
                    </tr>
                `;
            });
        }
    }
}

// 3. CÜZDAN VE İŞLEM YÖNETİMİ (SEÇME, SİLME, EKLEME)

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

    veri.cuzdanlar = veri.cuzdanlar.filter(c => c.id !== id);
    veri.islemler = veri.islemler.filter(i => i.cuzdanId !== id);

    if (veri.aktifCuzdanId === id) {
        veri.aktifCuzdanId = veri.cuzdanlar[0].id;
    }

    verileriKaydet(veri);
    ekraniGuncelle();
}

// İŞLEM SİLME FONKSİYONU
function islemSil(id) {
    if (!confirm("Bu işlemi silmek istediğinize emin misiniz?")) return;

    const veri = verileriGetir();
    veri.islemler = veri.islemler.filter(islem => islem.id !== id);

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

// Harcama / Gelir Ekleme Formu (butce_ekle.html)
const islemForm = document.getElementById("islem-ekle-form");
if (islemForm) {
    islemForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const ad = document.getElementById("islem-adi").value.trim();
        const tarih = document.getElementById("islem-tarih").value;
        const aciklama = document.getElementById("islem-aciklama").value.trim();
        const kategori = document.getElementById("kategori").value;
        const miktar = parseFloat(document.getElementById("miktar").value);

        if (!ad || !tarih || isNaN(miktar) || miktar <= 0) return;

        const veri = verileriGetir();
        const tip = (kategori === "gelir") ? "gelir" : "gider";

        const yeniIslem = {
            id: "islem_" + Date.now(),
            cuzdanId: veri.aktifCuzdanId,
            ad: ad,
            tarih: tarih,
            aciklama: aciklama,
            kategori: kategori.charAt(0).toUpperCase() + kategori.slice(1),
            tip: tip,
            miktar: miktar
        };

        veri.islemler.unshift(yeniIslem);
        veri.islemler.sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
        verileriKaydet(veri);
        ekraniGuncelle();
        islemForm.reset();
        alert("İşlem seçili cüzdana başarıyla eklendi!");
    });
}

// 4. FİLTRE DİNLEYİCİSİ, KARANLIK MOD VE BAŞLANGIÇ

//  FİLTRE KUTUSU VE KARANLIK MOD
const filtreKutusu = document.getElementById("islem-filtre");
if (filtreKutusu) {
    filtreKutusu.addEventListener("change", ekraniGuncelle);
}

const siralaKutusu = document.getElementById("islem-sirala");
if (siralaKutusu) {
    siralaKutusu.addEventListener("change", ekraniGuncelle);
}

function temayiUygula(tema){
    document.documentElement.setAttribute("data-theme", tema)
    const btn = document.getElementById("tema-butonu");
    if(btn) {
        btn.textContent = (tema == "dark") ? "☀️" : "🌙";
    }
}

function temaDegistir(){
    const yeniTema = (document.documentElement.getAttribute("data-theme") === "dark") ? "light": "dark";
    localStorage.setItem("butcex_tema", yeniTema);
    temayiUygula(yeniTema);
}
temayiUygula(localStorage.getItem("butcex_tema") || "light");



document.addEventListener("DOMContentLoaded", ekraniGuncelle);