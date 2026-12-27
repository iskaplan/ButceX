// 0. KULLANICI VE OTURUM YÖNETİMİ

function kullanicilariGetir() {
    const kayitli = localStorage.getItem("butcex_kullanicilar");
    return kayitli ? JSON.parse(kayitli) : [];
}

function kullanicilariKaydet(kullanicilar) {
    localStorage.setItem("butcex_kullanicilar", JSON.stringify(kullanicilar));
}

function aktifKullaniciGetir() {
    const aktif = localStorage.getItem("butcex_aktif_kullanici") || sessionStorage.getItem("butcex_aktif_kullanici");
    return aktif ? JSON.parse(aktif) : null;
}

function cikisYap() {
    localStorage.removeItem("butcex_aktif_kullanici");
    sessionStorage.removeItem("butcex_aktif_kullanici");
    window.location.href = "giris.html";
}

function kullaniciVeriAnahtari() {
    const aktif = aktifKullaniciGetir();
    return aktif ? `butcex_veri_${aktif.id}` : "butcex_verileri_misafir";
}

// ŞİFRE GÜVENLİĞİ YARDIMCILARI

const GUVENLIK_SORULARI = {
    "ilk-evcil": "İlk evcil hayvanınızın adı nedir?",
    "dogum-sehri": "Annenizin doğduğu şehir neresidir?",
    "ilkokul": "İlkokul öğretmeninizin soyadı nedir?",
    "ilk-araba": "İlk arabanızın modeli nedir?",
    "cocukluk-arkadasi": "Çocukluk arkadaşınızın adı nedir?"
};

const PBKDF2_TUR_SAYISI = 150000;

function baytlariHexeCevir(baytlar) {
    return Array.from(new Uint8Array(baytlar)).map(b => b.toString(16).padStart(2, "0")).join("");
}

// Her kullanıcı için rastgele "tuz" (salt) üretir
function rastgeleTuzUret() {
    return baytlariHexeCevir(crypto.getRandomValues(new Uint8Array(16)));
}

// Şifreyi PBKDF2-SHA256 ile tek yönlü özete (hash) çevirir. Şifrenin kendisi hiçbir yerde saklanmaz.
async function sifreHashle(sifre, tuz) {
    if (!window.crypto || !crypto.subtle) {
        throw new Error("Tarayıcınız güvenli şifreleme desteklemiyor.");
    }
    const kodlayici = new TextEncoder();
    const anahtar = await crypto.subtle.importKey("raw", kodlayici.encode(sifre), "PBKDF2", false, ["deriveBits"]);
    const bitler = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: kodlayici.encode(tuz), iterations: PBKDF2_TUR_SAYISI, hash: "SHA-256" },
        anahtar,
        256
    );
    return baytlariHexeCevir(bitler);
}

// Güvenlik cevabını büyük/küçük harf ve boşluk farkından bağımsız hale getirir
function cevabiNormallestir(cevap) {
    return cevap.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");
}

// Şifre kurallarına uymuyorsa hata mesajı, uyuyorsa null döner
function sifreKurallariniKontrolEt(sifre) {
    if (sifre.length < 8) return "Şifreniz en az 8 karakter olmalıdır.";
    if (!/[a-zA-ZçğıöşüÇĞİÖŞÜ]/.test(sifre)) return "Şifreniz en az bir harf içermelidir.";
    if (!/[0-9]/.test(sifre)) return "Şifreniz en az bir rakam içermelidir.";
    return null;
}

// 0-4 arası puan ve etiket döner
function sifreGucuHesapla(sifre) {
    if (!sifre) return { puan: 0, etiket: "" };
    let puan = 0;
    if (sifre.length >= 8) puan++;
    if (sifre.length >= 12) puan++;
    if (/[a-zçğıöşü]/.test(sifre) && /[A-ZÇĞİÖŞÜ]/.test(sifre)) puan++;
    if (/[0-9]/.test(sifre)) puan++;
    if (/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ]/.test(sifre)) puan++;
    if (sifreKurallariniKontrolEt(sifre)) puan = Math.min(puan, 1);

    if (puan <= 1) return { puan: 1, etiket: "Zayıf" };
    if (puan <= 3) return { puan: 2, etiket: "Orta" };
    return { puan: 3, etiket: "Güçlü" };
}

function sifreGucGostergesiBagla(inputId, onEk) {
    const input = document.getElementById(inputId);
    const dolgu = document.getElementById(onEk + "-guc-dolgu");
    const yazi = document.getElementById(onEk + "-guc-yazi");
    if (!input || !dolgu || !yazi) return;
    const varsayilanYazi = yazi.textContent;

    input.addEventListener("input", () => {
        const sonuc = sifreGucuHesapla(input.value);
        dolgu.className = sonuc.puan ? "guc-" + sonuc.puan : "";
        if (!input.value) {
            yazi.textContent = varsayilanYazi;
            return;
        }
        const kuralHatasi = sifreKurallariniKontrolEt(input.value);
        yazi.textContent = "Şifre gücü: " + sonuc.etiket + (kuralHatasi ? " — " + kuralHatasi : "");
    });
}

// Şifreyi doğrular.
async function kullaniciSifresiDogruMu(kullanici, sifre) {
    if (kullanici.sifreHash && kullanici.sifreTuz) {
        return (await sifreHashle(sifre, kullanici.sifreTuz)) === kullanici.sifreHash;
    }
    if (typeof kullanici.sifre === "string" && kullanici.sifre === sifre) {
        kullanici.sifreTuz = rastgeleTuzUret();
        kullanici.sifreHash = await sifreHashle(sifre, kullanici.sifreTuz);
        delete kullanici.sifre;
        return "tasindi";
    }
    return false;
}

// 1. LOCALSTORAGE VERİ YÖNETİMİ (KULLANICIYA ÖZEL)

function verileriGetir() {
    const anahtar = kullaniciVeriAnahtari();
    const kayitli = localStorage.getItem(anahtar);
    if (kayitli) {
        return JSON.parse(kayitli);
    } else {
        const varsayilanVeri = {
            aktifCuzdanId: "cuzdan_1",
            cuzdanlar: [
                { id: "cuzdan_1", ad: "Nakit Cüzdan", baslangicBakiye: 0 },
                { id: "cuzdan_2", ad: "Banka Hesabı", baslangicBakiye: 0 }
            ],
            islemler: []
        };
        verileriKaydet(varsayilanVeri);
        return varsayilanVeri;
    }
}

function verileriKaydet(veri) {
    localStorage.setItem(kullaniciVeriAnahtari(), JSON.stringify(veri));
}

// 2. ORTAK EKRAN GÜNCELLEME (TÜM SAYFALARDA ÇALIŞIR)

function ekraniGuncelle() {
    const aktifKullanici = aktifKullaniciGetir();

    // Oturum açılmadıysa bütçe sayfalarına erişimi engelle
    const korumaliSayfaMi = document.getElementById("genel-bakiye") || document.getElementById("islem-ekle-form");
    if (korumaliSayfaMi && !aktifKullanici) {
        window.location.href = "giris.html";
        return;
    }

    // Navbar'da giriş/kayıt linklerini kullanıcı adı ve çıkış butonuyla değiştir
    const authAlani = document.getElementById("nav-auth-alani");
    if (authAlani && aktifKullanici) {
        authAlani.innerHTML = `
            <li style="color: var(--text-on-dark); font-weight: 600;">👤 ${guvenliMetin(aktifKullanici.adSoyad)}</li>
            <li><button type="button" onclick="cikisYap()" class="btn-cikis">Çıkış Yap</button></li>
        `;
    }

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
                    <span>💳 ${guvenliMetin(cuzdan.ad)}</span>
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

    // "Ana Sayfa" (index.html) giriş durumuna göre düzenle
    if (document.getElementById("misafir-ekrani")) {
        anaSayfayiDoldur(veri, aktifKullanici);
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
    tasarrufHedefiniGuncelle(veri);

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

        const filtreEl = document.getElementById("islem-filtre");
        const seciliFiltre = filtreEl ? filtreEl.value : "hepsi";

        let filtrelenmisIslemler = cIslemler;

        if (seciliFiltre === "gelir") {
            filtrelenmisIslemler = cIslemler.filter(i => i.tip === "gelir");
        } else if (seciliFiltre === "tum-gider") {
            filtrelenmisIslemler = cIslemler.filter(i => i.tip === "gider");
        } else if (seciliFiltre !== "hepsi") {
            filtrelenmisIslemler = cIslemler.filter(i => i.kategori.toLowerCase() === seciliFiltre);
        }

        const aramaEl = document.getElementById("islem-arama");
        const aramaMetni = aramaEl ? aramaEl.value.trim().toLocaleLowerCase("tr-TR") : "";

        if(aramaMetni) {
            filtrelenmisIslemler = filtrelenmisIslemler.filter(i => i.ad.toLocaleLowerCase("tr-TR").includes(aramaMetni) || (i.aciklama && i.aciklama.toLocaleLowerCase("tr-TR").includes(aramaMetni)));
        }

        // Tarih aralığına göre filtreleme (tarihler "YYYY-AA-GG" biçiminde)
        const baslangicEl = document.getElementById("islem-tarih-baslangic");
        const bitisEl = document.getElementById("islem-tarih-bitis");
        let baslangicTarih = baslangicEl ? baslangicEl.value : "";
        let bitisTarih = bitisEl ? bitisEl.value : "";

        // Başlangıç bitişten sonra seçildiyse tarihleri yer değiştir
        if (baslangicTarih && bitisTarih && baslangicTarih > bitisTarih) {
            [baslangicTarih, bitisTarih] = [bitisTarih, baslangicTarih];
            baslangicEl.value = baslangicTarih;
            bitisEl.value = bitisTarih;
        }

        if (baslangicTarih) {
            filtrelenmisIslemler = filtrelenmisIslemler.filter(i => i.tarih >= baslangicTarih);
        }
        if (bitisTarih) {
            filtrelenmisIslemler = filtrelenmisIslemler.filter(i => i.tarih <= bitisTarih);
        }

        const ozetEl = document.getElementById("tarih-filtre-ozet");
        if (ozetEl) {
            if (baslangicTarih || bitisTarih) {
                let aralikGelir = 0;
                let aralikGider = 0;
                filtrelenmisIslemler.forEach(i => {
                    if (i.tip === "gelir") aralikGelir += i.miktar;
                    else aralikGider += i.miktar;
                });
                ozetEl.innerHTML = `${filtrelenmisIslemler.length} işlem · <span class="gelir-yazi">+${aralikGelir} $</span> / <span class="gider-yazi">-${aralikGider} $</span>`;
            } else {
                ozetEl.textContent = "";
            }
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
                        <td class="tablo-metin-kisalt" title="${guvenliMetin(islem.ad)}"><strong>${guvenliMetin(islem.ad)}</strong></td>
                        <td class="tablo-metin-kisalt" title="${guvenliMetin(aciklamaMetni)}" style="color: var(--text-muted);">${guvenliMetin(aciklamaMetni)}</td>
                        <td><span class="badge ${rozetClass}">${islem.kategori}</span></td>
                        <td class="${renkClass}">${isaret}${islem.miktar} $</td>
                        <td>
                            <div style="display: flex; gap: 6px;">
                                <button type="button" class="btn-islem-tekrarla" onclick="islemTekrarla('${islem.id}')" title="Bugünün tarihiyle tekrarla">↻</button>
                                <button type="button" class="btn-islem-duzenle" onclick="islemDuzenleAc('${islem.id}')" title="İşlemi Düzenle">✎</button>
                                <button type="button" class="btn-islem-sil" onclick="islemSil('${islem.id}')" title="İşlemi Sil">✕</button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        }
    }
}

function anaSayfayiDoldur(veri, aktifKullanici) {
    const misafirEkrani = document.getElementById("misafir-ekrani");
    const kullaniciEkrani = document.getElementById("kullanici-ekrani");

    if (!aktifKullanici) {
        misafirEkrani.style.display = "block";
        kullaniciEkrani.style.display = "none";
        return;
    }

    misafirEkrani.style.display = "none";
    kullaniciEkrani.style.display = "block";

    document.getElementById("ana-hosgeldin").textContent = `Hoş geldin, ${aktifKullanici.adSoyad} 👋`;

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

    document.getElementById("ana-toplam-bakiye").textContent = genelBakiye + " $";
    document.getElementById("ana-toplam-gelir").textContent = "+" + genelGelir + " $";
    document.getElementById("ana-toplam-gider").textContent = "-" + genelGider + " $";

    const sonIslemler = [...veri.islemler]
        .sort((a, b) => new Date(b.tarih) - new Date(a.tarih))
        .slice(0, 5);

    const tbody = document.getElementById("ana-son-islemler");
    tbody.innerHTML = "";

    if (sonIslemler.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #94a3b8;">Henüz kayıtlı bir işleminiz bulunmuyor.</td></tr>`;
        return;
    }

    sonIslemler.forEach(islem => {
        const cuzdan = veri.cuzdanlar.find(c => c.id === islem.cuzdanId);
        const cuzdanAdi = cuzdan ? cuzdan.ad : "-";
        const isaret = islem.tip === "gelir" ? "+" : "-";
        const renkClass = islem.tip === "gelir" ? "gelir-yazi" : "gider-yazi";
        const rozetClass = islem.tip === "gelir" ? "badge-gelir" : "badge-gider";

        tbody.innerHTML += `
            <tr>
                <td>${islem.tarih}</td>
                <td>${guvenliMetin(cuzdanAdi)}</td>
                <td><strong>${guvenliMetin(islem.ad)}</strong></td>
                <td><span class="badge ${rozetClass}">${islem.kategori}</span></td>
                <td class="${renkClass}">${isaret}${islem.miktar} $</td>
            </tr>
        `;
    });
}

// 3. CÜZDAN, İŞLEM VE KULLANICI YÖNETİMİ

function cuzdanSec(id) {
    const veri = verileriGetir();
    veri.aktifCuzdanId = id;
    verileriKaydet(veri);
    ekraniGuncelle();
}

function cuzdanSil(event, id) {
    event.stopPropagation();

    const veri = verileriGetir();

    if (veri.cuzdanlar.length <= 1) {
        alert("Sistemde en az bir cüzdan bulunmalıdır!");
        return;
    }

    if (!confirm("Bu cüzdanı silmek istediğinize emin misiniz?")) return;
    
    // Silinen cüzdandan kumbaraya aktarılan parayı birikimden düş
    if (veri.hedef) {
        const aktarilan = veri.islemler
            .filter(i => i.cuzdanId === id && i.kategori === "Tasarruf")
            .reduce((t, i) => t + (i.tip === "gider" ? i.miktar : -i.miktar), 0);
        veri.hedef.biriken = Math.max(0, (veri.hedef.biriken || 0) - Math.max(0, aktarilan));
    }

    veri.cuzdanlar = veri.cuzdanlar.filter(c => c.id !== id);
    veri.islemler = veri.islemler.filter(i => i.cuzdanId !== id);

    if (veri.aktifCuzdanId === id) {
        veri.aktifCuzdanId = veri.cuzdanlar[0].id;
    }

    verileriKaydet(veri);
    ekraniGuncelle();
}

function islemSil(id) {
    if (verileriGetir().islemler.some(i => i.id === id && i.kategori === "Tasarruf")) { 
        alert("Tasarruf işlemleri silinemez. Parayı geri almak için \"Geri Çek\" butonunu kullanın."); 
        return; 
    }
    if (!confirm("Bu işlemi silmek istediğinize emin misiniz?")) return;

    const veri = verileriGetir();
    veri.islemler = veri.islemler.filter(islem => islem.id !== id);

    verileriKaydet(veri);
    ekraniGuncelle();
}

// İŞLEM TEKRARLAMA (ÖNCE DÜZENLEME PENCERESİNİ AÇAR, SONRA YENİ KAYIT EKLER)
function islemTekrarla(id) {
    const veri = verileriGetir();
    const kaynakIslem = veri.islemler.find(i => i.id === id);
    if (!kaynakIslem) return;

    if (kaynakIslem.kategori === "Tasarruf") { alert("Tasarruf işlemleri buradan değiştirilemez."); return; }

    // ID'yi boş bırakıyoruz ki form kaydedildiğinde mevcut işlemi ezmek yerine yeni işlem eklesin
    document.getElementById("duzenle-id").value = "";
    document.getElementById("duzenle-ad").value = kaynakIslem.ad;
    document.getElementById("duzenle-tarih").value = new Date().toLocaleDateString("en-CA");
    document.getElementById("duzenle-aciklama").value = kaynakIslem.aciklama || "";
    document.getElementById("duzenle-kategori").value = kaynakIslem.kategori.toLowerCase();
    document.getElementById("duzenle-miktar").value = kaynakIslem.miktar;

    const modalBaslik = document.querySelector("#duzenle-modal h2");
    const kaydetBtn = document.querySelector('#islem-duzenle-form button[type="submit"]');
    if (modalBaslik) modalBaslik.textContent = "İşlemi Tekrarla";
    if (kaydetBtn) kaydetBtn.textContent = "Yeni İşlem Olarak Ekle";

    document.getElementById("duzenle-modal").style.display = "flex";
}

// MEVCUT İŞLEMİ DÜZENLEME PENCERESİNİ AÇMA
function islemDuzenleAc(id) {
    const veri = verileriGetir();
    const islem = veri.islemler.find(i => i.id === id);
    if (!islem) return;

    if (islem.kategori === "Tasarruf") { alert("Tasarruf işlemleri buradan değiştirilemez."); return; }

    document.getElementById("duzenle-id").value = islem.id;
    document.getElementById("duzenle-ad").value = islem.ad;
    document.getElementById("duzenle-tarih").value = islem.tarih;
    document.getElementById("duzenle-aciklama").value = islem.aciklama || "";
    document.getElementById("duzenle-kategori").value = islem.kategori.toLowerCase();
    document.getElementById("duzenle-miktar").value = islem.miktar;

    const modalBaslik = document.querySelector("#duzenle-modal h2");
    const kaydetBtn = document.querySelector('#islem-duzenle-form button[type="submit"]');
    if (modalBaslik) modalBaslik.textContent = "İşlemi Düzenle";
    if (kaydetBtn) kaydetBtn.textContent = "Değişiklikleri Kaydet";

    document.getElementById("duzenle-modal").style.display = "flex";
}

function islemDuzenleKapat() {
    document.getElementById("duzenle-modal").style.display = "none";
}

// DÜZENLEME VE TEKRARLAMA FORMU KAYDETME İŞLEMİ
const islemDuzenleForm = document.getElementById("islem-duzenle-form");
if (islemDuzenleForm) {
    islemDuzenleForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const id = document.getElementById("duzenle-id").value;
        const ad = document.getElementById("duzenle-ad").value.trim();
        const tarih = document.getElementById("duzenle-tarih").value;
        const aciklama = document.getElementById("duzenle-aciklama").value.trim();
        const kategori = document.getElementById("duzenle-kategori").value;
        const miktar = parseFloat(document.getElementById("duzenle-miktar").value);

        if (!ad || !tarih || isNaN(miktar) || miktar <= 0) return;

        const veri = verileriGetir();
        const islemVerisi = {
            ad: ad,
            tarih: tarih,
            aciklama: aciklama,
            kategori: kategori.charAt(0).toUpperCase() + kategori.slice(1),
            tip: (kategori === "gelir") ? "gelir" : "gider",
            miktar: miktar
        };

        if (id) {
            // ID varsa mevcut işlemi güncelle
            const index = veri.islemler.findIndex(i => i.id === id);
            if (index !== -1) {
                veri.islemler[index] = { ...veri.islemler[index], ...islemVerisi };
            }
        } else {
            // ID boşsa (Tekrarla butonundan gelindiyse) yeni kayıt olarak ekle
            veri.islemler.unshift({
                id: "islem_" + Date.now(),
                cuzdanId: veri.aktifCuzdanId,
                ...islemVerisi
            });
        }

        veri.islemler.sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
        verileriKaydet(veri);
        islemDuzenleKapat();
        ekraniGuncelle();
    });
}

// TASARRUF HEDEFİ YÖNETİMİ (BAĞIMSIZ KUMBARA)
function tasarrufHedefiniGuncelle(veri) {
    const form = document.getElementById("hedef-form");
    const durumAlani = document.getElementById("hedef-durum-alani");
    const duzenleBtn = document.getElementById("hedef-duzenle-btn");
    if (!form || !durumAlani) return;

    if (!veri.hedef) {
        form.style.display = "block";
        durumAlani.style.display = "none";
        if (duzenleBtn) duzenleBtn.style.display = "none";
        return;
    }

    form.style.display = "none";
    durumAlani.style.display = "block";
    if (duzenleBtn) duzenleBtn.style.display = "inline-block";

    const hedefTutar = veri.hedef.tutar;
    const biriken = veri.hedef.biriken || 0;
    const yuzde = Math.min(100, Math.round((biriken / hedefTutar) * 100));
    const kalan = Math.max(0, hedefTutar - biriken);

    document.getElementById("gosterilen-hedef-adi").textContent = veri.hedef.ad;
    document.getElementById("hedef-yuzde-yazi").textContent = `%${yuzde}`;
    document.getElementById("hedef-oran-yazi").textContent = `${biriken.toFixed(2)} $ / ${hedefTutar} $`;
    document.getElementById("hedef-progress-bar").style.width = `${yuzde}%`;

    const kalanEl = document.getElementById("hedef-kalan-yazi");
    if (biriken >= hedefTutar) {
        kalanEl.textContent = "🎉 Tebrikler! Birikim hedefinize ulaştınız.";
        kalanEl.style.color = "var(--accent)";
    } else {
        kalanEl.textContent = `Hedefe ulaşmak için ${kalan.toFixed(2)} $ kaldı.`;
        kalanEl.style.color = "var(--text-muted)";
    }

    // Aktarım yapılacak cüzdan listesini güncel bakiyeleriyle doldur
    const cuzdanSelect = document.getElementById("hedef-kaynak-cuzdan");
    if (cuzdanSelect) {
        const oncekiSecim = cuzdanSelect.value;
        cuzdanSelect.innerHTML = "";
        veri.cuzdanlar.forEach(c => {
            const bakiye = cuzdanBakiyeHesapla(veri, c);
            cuzdanSelect.innerHTML += `<option value="${c.id}">${guvenliMetin(c.ad)} (${bakiye} $)</option>`;
        });
        if (oncekiSecim && veri.cuzdanlar.some(c => c.id === oncekiSecim)) {
            cuzdanSelect.value = oncekiSecim;
        }
    }
}

function hedefFormuAc() {
    const veri = verileriGetir();
    const form = document.getElementById("hedef-form");
    const durumAlani = document.getElementById("hedef-durum-alani");
    if (!form || !durumAlani) return;

    if (veri.hedef) {
        document.getElementById("hedef-adi").value = veri.hedef.ad;
        document.getElementById("hedef-tutar").value = veri.hedef.tutar;
    }
    form.style.display = "block";
    durumAlani.style.display = "none";
}

// Hedef Oluşturma / Güncelleme
const hedefForm = document.getElementById("hedef-form");
if (hedefForm) {
    hedefForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const ad = document.getElementById("hedef-adi").value.trim();
        const tutar = parseFloat(document.getElementById("hedef-tutar").value);

        if (!ad || isNaN(tutar) || tutar <= 0) return;

        const veri = verileriGetir();
        const mevcutBiriken = veri.hedef ? (veri.hedef.biriken || 0) : 0;

        veri.hedef = { ad: ad, tutar: tutar, biriken: mevcutBiriken };
        verileriKaydet(veri);
        ekraniGuncelle();
    });
}

// Cüzdandan Tasarruf Hedefine Para Aktarma
const hedefAktarForm = document.getElementById("hedef-aktar-form");
if (hedefAktarForm) {
    hedefAktarForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const cuzdanId = document.getElementById("hedef-kaynak-cuzdan").value;
        const miktar = parseFloat(document.getElementById("hedef-aktar-tutar").value);
        if (!cuzdanId || isNaN(miktar) || miktar <= 0) return;

        const veri = verileriGetir();
        if (!veri.hedef) return;

        const kaynakCuzdan = veri.cuzdanlar.find(c => c.id === cuzdanId);
        if (!kaynakCuzdan) return;

        const mevcutCuzdanBakiyesi = cuzdanBakiyeHesapla(veri, kaynakCuzdan);
        if (miktar > mevcutCuzdanBakiyesi) {
            alert(`Seçili cüzdanda yeterli bakiye yok! (Mevcut: ${mevcutCuzdanBakiyesi} $)`);
            return;
        }

        // Kumbaraya ekle ve seçili cüzdandan gider olarak düş
        veri.hedef.biriken = (veri.hedef.biriken || 0) + miktar;
        veri.islemler.unshift({
            id: "islem_" + Date.now(),
            cuzdanId: cuzdanId,
            ad: `Tasarruf: ${veri.hedef.ad}`,
            tarih: new Date().toLocaleDateString("en-CA"),
            aciklama: "Tasarruf hedefine aktarılan tutar",
            kategori: "Tasarruf",
            tip: "gider",
            miktar: miktar
        });

        verileriKaydet(veri);
        hedefAktarForm.reset();
        ekraniGuncelle();
    });
}

// Tasarruf Hedefinden Seçili Cüzdana Para Geri Çekme
function hedeftenParaCek() {
    const cuzdanId = document.getElementById("hedef-kaynak-cuzdan").value;
    const miktar = parseFloat(document.getElementById("hedef-aktar-tutar").value);

    if (!cuzdanId || isNaN(miktar) || miktar <= 0) {
        alert("Geri çekmek istediğiniz geçerli bir tutar girin.");
        return;
    }

    const veri = verileriGetir();
    if (!veri.hedef) return;

    const mevcutBiriken = veri.hedef.biriken || 0;
    if (miktar > mevcutBiriken) {
        alert(`Tasarruf kumbarasında bu kadar birikim yok! (Mevcut: ${mevcutBiriken} $)`);
        return;
    }

    veri.hedef.biriken = mevcutBiriken - miktar;
    veri.islemler.unshift({
        id: "islem_" + Date.now(),
        cuzdanId: cuzdanId,
        ad: `Tasarruf İadesi: ${veri.hedef.ad}`,
        tarih: new Date().toLocaleDateString("en-CA"),
        aciklama: "Tasarruf hedefinden cüzdana aktarıldı",
        kategori: "Tasarruf",
        tip: "gelir",
        miktar: miktar
    });

    verileriKaydet(veri);
    document.getElementById("hedef-aktar-form").reset();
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

// Kayıt Ol Formu (kayit.html)
const kayitForm = document.getElementById("kayit-form");
if (kayitForm) {
    sifreGucGostergesiBagla("kayit-sifre", "kayit-sifre");

    kayitForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const adSoyad = document.getElementById("kayit-ad").value.trim();
        const eposta = document.getElementById("kayit-eposta").value.trim().toLowerCase();
        const sifre = document.getElementById("kayit-sifre").value;
        const sifreTekrarEl = document.getElementById("kayit-sifre-tekrar");
        const guvenlikSoruEl = document.getElementById("kayit-guvenlik-soru");
        const guvenlikCevapEl = document.getElementById("kayit-guvenlik-cevap");
        const guvenlikSorusu = guvenlikSoruEl ? guvenlikSoruEl.value : "";
        const guvenlikCevabi = guvenlikCevapEl ? cevabiNormallestir(guvenlikCevapEl.value) : "";
        const hataKutusu = document.getElementById("kayit-hata");

        const hataGoster = (mesaj) => {
            if (hataKutusu) hataKutusu.textContent = mesaj;
            else alert(mesaj);
        };

        const epostaGecerliMi = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta);

        if (!adSoyad || !eposta || !sifre) {
            hataGoster("Lütfen tüm alanları doldurun.");
            return;
        }
        if (!epostaGecerliMi) {
            hataGoster("Geçerli bir e-posta adresi girin.");
            return;
        }
        const sifreKuralHatasi = sifreKurallariniKontrolEt(sifre);
        if (sifreKuralHatasi) {
            hataGoster(sifreKuralHatasi);
            return;
        }
        if (sifreTekrarEl && sifre !== sifreTekrarEl.value) {
            hataGoster("Girdiğiniz şifreler birbiriyle eşleşmiyor.");
            return;
        }
        if (!GUVENLIK_SORULARI[guvenlikSorusu]) {
            hataGoster("Lütfen bir güvenlik sorusu seçin.");
            return;
        }
        if (guvenlikCevabi.length < 2) {
            hataGoster("Lütfen güvenlik sorusunun cevabını yazın.");
            return;
        }

        const kullanicilar = kullanicilariGetir();
        if (kullanicilar.some(k => k.eposta === eposta)) {
            hataGoster("Bu e-posta adresi zaten kayıtlı.");
            return;
        }

        let yeniKullanici;
        try {
            const sifreTuz = rastgeleTuzUret();
            const guvenlikCevapTuz = rastgeleTuzUret();
            yeniKullanici = {
                id: "usr_" + Date.now(),
                adSoyad: adSoyad,
                eposta: eposta,
                sifreTuz: sifreTuz,
                sifreHash: await sifreHashle(sifre, sifreTuz),
                guvenlikSorusu: guvenlikSorusu,
                guvenlikCevapTuz: guvenlikCevapTuz,
                guvenlikCevapHash: await sifreHashle(guvenlikCevabi, guvenlikCevapTuz)
            };
        } catch (hata) {
            hataGoster(hata.message);
            return;
        }

        kullanicilar.push(yeniKullanici);
        kullanicilariKaydet(kullanicilar);

        if (hataKutusu) hataKutusu.textContent = "";
        window.location.href = "giris.html?kayit=basarili";
    });
}

// Giriş Yap Formu (giris.html)
const girisForm = document.getElementById("giris-form");
if (girisForm) {
    const hataKutusu = document.getElementById("giris-hata");

    if (window.location.search.includes("kayit=basarili") && hataKutusu) {
        hataKutusu.style.color = "#16a34a";
        hataKutusu.textContent = "Kayıt başarılı! Şimdi giriş yapabilirsiniz.";
    }

    if (window.location.search.includes("sifre=guncellendi") && hataKutusu) {
        hataKutusu.style.color = "#16a34a";
        hataKutusu.textContent = "Şifreniz başarıyla güncellendi! Yeni şifrenizle giriş yapabilirsiniz.";
    }

    girisForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const eposta = document.getElementById("giris-eposta").value.trim().toLowerCase();
        const sifre = document.getElementById("giris-sifre").value;

        const kullanicilar = kullanicilariGetir();
        const aday = kullanicilar.find(k => k.eposta === eposta);
        let sonuc = false;
        try {
            sonuc = aday ? await kullaniciSifresiDogruMu(aday, sifre) : false;
        } catch (hata) {
            if (hataKutusu) hataKutusu.textContent = hata.message;
            return;
        }
        if (sonuc === "tasindi") kullanicilariKaydet(kullanicilar);
        const bulunan = sonuc ? aday : null;

        if (!bulunan) {
            if (hataKutusu) {
                hataKutusu.style.color = "#dc2626";
                hataKutusu.textContent = "E-posta adresi veya şifre hatalı!";
            } else {
                alert("E-posta adresi veya şifre hatalı!");
            }
            return;
        }

        // Önceki oturumu temizle, sonra "Beni Hatırla" seçimine göre kaydet
        localStorage.removeItem("butcex_aktif_kullanici");
        sessionStorage.removeItem("butcex_aktif_kullanici");
        const oturumDeposu = document.getElementById("beni-hatirla").checked ? localStorage : sessionStorage;
        oturumDeposu.setItem("butcex_aktif_kullanici", JSON.stringify({
            id: bulunan.id,
            adSoyad: bulunan.adSoyad,
            eposta: bulunan.eposta
        }));

        window.location.href = "index.html";
    });
}

const sifreSifirlaForm = document.getElementById("sifre-sifirla-form");
if (sifreSifirlaForm) {
    let dogrulananEposta = null;

    sifreGucGostergesiBagla("sifirla-yeni-sifre", "sifirla-yeni-sifre");

    sifreSifirlaForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const epostaInput = document.getElementById("sifirla-eposta");
        const eposta = epostaInput.value.trim().toLowerCase();
        const mesajKutusu = document.getElementById("sifirla-mesaj");

        // 1. AŞAMA: Kayıtlı e-postayı kontrol et
        if (!dogrulananEposta) {
            const kullanicilar = kullanicilariGetir();
            const hesap = kullanicilar.find(k => k.eposta === eposta);

            if (!hesap) {
                mesajKutusu.style.color = "#dc2626";
                mesajKutusu.textContent = "Bu e-posta adresiyle kayıtlı bir hesap bulunamadı.";
                return;
            }

            // Güvenlik sorusu olmayan (Hafta 8.2 öncesi açılmış) hesaplar bu yolla sıfırlanamaz
            if (!hesap.guvenlikSorusu || !hesap.guvenlikCevapHash) {
                mesajKutusu.style.color = "#dc2626";
                mesajKutusu.textContent = "Bu hesap için güvenlik sorusu tanımlı değil, şifre bu ekrandan sıfırlanamaz.";
                return;
            }

            dogrulananEposta = eposta;
            epostaInput.disabled = true;

            document.getElementById("sifirla-guvenlik-soru").textContent = GUVENLIK_SORULARI[hesap.guvenlikSorusu] || "Güvenlik Sorusu";
            document.getElementById("sifirla-guvenlik-cevap").required = true;
            document.getElementById("yeni-sifre-alanlari").style.display = "block";
            document.getElementById("sifirla-yeni-sifre").required = true;
            document.getElementById("sifirla-yeni-sifre-tekrar").required = true;
            document.getElementById("sifirla-buton").textContent = "Şifreyi Güncelle";

            mesajKutusu.style.color = "#16a34a";
            mesajKutusu.textContent = "Güvenlik sorusunu cevaplayın ve yeni şifrenizi belirleyin.";
            return;
        }

        // 2. AŞAMA: Yeni şifreyi doğrula ve localStorage üzerinde güncelle
        const yeniSifre = document.getElementById("sifirla-yeni-sifre").value;
        const yeniSifreTekrar = document.getElementById("sifirla-yeni-sifre-tekrar").value;
        const guvenlikCevabi = cevabiNormallestir(document.getElementById("sifirla-guvenlik-cevap").value);

        const yeniSifreKuralHatasi = sifreKurallariniKontrolEt(yeniSifre);
        if (yeniSifreKuralHatasi) {
            mesajKutusu.style.color = "#dc2626";
            mesajKutusu.textContent = yeniSifreKuralHatasi;
            return;
        }

        if (yeniSifre !== yeniSifreTekrar) {
            mesajKutusu.style.color = "#dc2626";
            mesajKutusu.textContent = "Girdiğiniz şifreler birbiriyle eşleşmiyor.";
            return;
        }

        const kullanicilar = kullanicilariGetir();
        const index = kullanicilar.findIndex(k => k.eposta === dogrulananEposta);

        if (index !== -1) {
            const hesap = kullanicilar[index];
            try {
                const cevapHash = await sifreHashle(guvenlikCevabi, hesap.guvenlikCevapTuz);
                if (cevapHash !== hesap.guvenlikCevapHash) {
                    mesajKutusu.style.color = "#dc2626";
                    mesajKutusu.textContent = "Güvenlik sorusunun cevabı hatalı.";
                    return;
                }
                hesap.sifreTuz = rastgeleTuzUret();
                hesap.sifreHash = await sifreHashle(yeniSifre, hesap.sifreTuz);
                delete hesap.sifre;
            } catch (hata) {
                mesajKutusu.style.color = "#dc2626";
                mesajKutusu.textContent = hata.message;
                return;
            }
            kullanicilariKaydet(kullanicilar);
            window.location.href = "giris.html?sifre=guncellendi";
        }
    });
}

//  Şifre göster/gizle butonları (giris, kayit, yeni_sifre)
document.querySelectorAll(".sifre-goster-btn").forEach(buton => {
    buton.addEventListener("click", () => {
        const hedef = document.getElementById(buton.dataset.hedef);
        if (!hedef) return;
        const gizli = hedef.type === "password";
        hedef.type = gizli ? "text" : "password";
        const etiket = gizli ? "Şifreyi gizle" : "Şifreyi göster";
        buton.setAttribute("aria-label", etiket);
        buton.title = etiket;
        buton.classList.toggle("aktif", gizli);
    });
});


// 4. FİLTRE DİNLEYİCİLERİ, KARANLIK MOD VE BAŞLANGIÇ

const filtreKutusu = document.getElementById("islem-filtre");
if (filtreKutusu) {
    filtreKutusu.addEventListener("change", ekraniGuncelle);
}

const siralaKutusu = document.getElementById("islem-sirala");
if (siralaKutusu) {
    siralaKutusu.addEventListener("change", ekraniGuncelle);
}

const aramaKutusu = document.getElementById("islem-arama");
if(aramaKutusu){
    aramaKutusu.addEventListener("input",ekraniGuncelle);
}

// Tarih aralığı filtresi dinleyicileri
const tarihBaslangicKutusu = document.getElementById("islem-tarih-baslangic");
const tarihBitisKutusu = document.getElementById("islem-tarih-bitis");
if (tarihBaslangicKutusu) {
    tarihBaslangicKutusu.addEventListener("change", ekraniGuncelle);
}
if (tarihBitisKutusu) {
    tarihBitisKutusu.addEventListener("change", ekraniGuncelle);
}

const tarihTemizleButon = document.getElementById("tarih-filtre-temizle");
if (tarihTemizleButon) {
    tarihTemizleButon.addEventListener("click", () => {
        if (tarihBaslangicKutusu) tarihBaslangicKutusu.value = "";
        if (tarihBitisKutusu) tarihBitisKutusu.value = "";
        ekraniGuncelle();
    });
}

function temayiUygula(tema) {
    document.documentElement.setAttribute("data-theme", tema);
    const btn = document.getElementById("tema-butonu");
    if (btn) {
        btn.textContent = (tema == "dark") ? "☀️" : "🌙";
    }
}

function temaDegistir() {
    const yeniTema = (document.documentElement.getAttribute("data-theme") === "dark") ? "light" : "dark";
    localStorage.setItem("butcex_tema", yeniTema);
    temayiUygula(yeniTema);
}
temayiUygula(localStorage.getItem("butcex_tema") || "light");

// 5. CANLI PİYASA VERİLERİ (API ENTEGRASYONU)

async function canliKurlariGetir() {
    const usdEl = document.getElementById("usd-kuru");
    const eurEl = document.getElementById("eur-kuru");
    const altinEl = document.getElementById("altin-kuru");
    const rozetEl = document.querySelector(".canli-rozet");

    // Sayfada piyasa kutusu yoksa (örneğin giriş sayfasında) istek atma
    if (!usdEl || !eurEl || !altinEl) return;

    const anaUrl = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json";
    const yedekUrl = "https://fastly.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json";
    try {
        let yanit = await fetch(anaUrl).catch(() => null);
        if (!yanit || !yanit.ok) {
            yanit = await fetch(yedekUrl);
        }
        if (!yanit.ok) {
            throw new Error("Kur servisine ulaşılamadı");
        }

        const veri = await yanit.json();
        const kurlar = veri.try;

        // API 1 TRY karşılığını verdiği için 1'e bölerek dövizin TL değerini buluyoruz
        const usdTry = (1 / kurlar.usd).toFixed(2);
        const eurTry = (1 / kurlar.eur).toFixed(2);
        // 1 Troy Ons (XAU) = 31.1035 gram
        const gramAltinTry = ((1 / kurlar.xau) / 31.1035).toFixed(2);

        usdEl.textContent = `${usdTry} ₺`;
        eurEl.textContent = `${eurTry} ₺`;
        altinEl.textContent = `${gramAltinTry} ₺`;

        // Çevrimdışı durumlar için son kurları tarayıcı hafızasına yedekle
        localStorage.setItem("butcex_son_kurlar", JSON.stringify({
            usd: usdTry,
            eur: eurTry,
            altin: gramAltinTry,
            tarih: veri.date
        }));

        if (rozetEl) {
            rozetEl.textContent = "● CANLI";
            rozetEl.style.color = "#059669";
        }
    } catch (hata) {
        const kayitliKur = localStorage.getItem("butcex_son_kurlar");
        if (kayitliKur) {
            const eski = JSON.parse(kayitliKur);
            usdEl.textContent = `${eski.usd} ₺`;
            eurEl.textContent = `${eski.eur} ₺`;
            altinEl.textContent = `${eski.altin} ₺`;
        }

        if (rozetEl) {
            rozetEl.textContent = "● ÖNBELLEK";
            rozetEl.style.color = "#d97706";
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    ekraniGuncelle();
    canliKurlariGetir();
});

// Kullanıcının yazdığı metni HTML olarak çalışmayacak hale getirir
function guvenliMetin(metin) {
    return String(metin).replace(/[&<>"']/g, k => "&#" + k.charCodeAt(0) + ";");
}


// Geri bildirim formu: sayfayı yenilemeden mesajı tarayıcıya kaydeder
document.querySelectorAll(".feedback-form").forEach(form => {
    form.addEventListener("submit", e => {
        e.preventDefault();
        const liste = JSON.parse(localStorage.getItem("butcex_geri_bildirimler") || "[]");
        liste.push({
            eposta: form.feedback_mail.value,
            mesaj: form.feedback_text.value,
            tarih: new Date().toISOString()
        });
        localStorage.setItem("butcex_geri_bildirimler", JSON.stringify(liste));
        form.reset();
        alert("Geri bildiriminiz bu tarayıcıya kaydedildi. Teşekkürler!");
    });
});


// E-posta doğrulama: 6 sayfadaki bütün e-posta alanlarını kontrol eder
document.querySelectorAll('input[type="email"]').forEach(input => {
    const kontrolEt = () => {
        const eposta = input.value.trim();
        if (!eposta) {
            input.setCustomValidity("Lütfen e-posta adresinizi yazın.");
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(eposta)) {
            input.setCustomValidity("Geçerli bir e-posta adresi girin. Örnek: ad@site.com");
        } else {
            input.setCustomValidity("");
        }
    };
    input.addEventListener("input", kontrolEt);
    input.form.addEventListener("click", kontrolEt, true);
});