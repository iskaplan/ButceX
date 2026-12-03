// 0. KULLANICI VE OTURUM YÖNETİMİ

function kullanicilariGetir() {
    const kayitli = localStorage.getItem("butcex_kullanicilar");
    return kayitli ? JSON.parse(kayitli) : [];
}

function kullanicilariKaydet(kullanicilar) {
    localStorage.setItem("butcex_kullanicilar", JSON.stringify(kullanicilar));
}

function aktifKullaniciGetir() {
    const aktif = localStorage.getItem("butcex_aktif_kullanici");
    return aktif ? JSON.parse(aktif) : null;
}

function cikisYap() {
    localStorage.removeItem("butcex_aktif_kullanici");
    window.location.href = "giris.html";
}

function kullaniciVeriAnahtari() {
    const aktif = aktifKullaniciGetir();
    return aktif ? `butcex_veri_${aktif.id}` : "butcex_verileri_misafir";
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
            <li style="color: var(--text-on-dark); font-weight: 600;">👤 ${aktifKullanici.adSoyad}</li>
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
        } else if (seciliFiltre === "gider") {
            filtrelenmisIslemler = cIslemler.filter(i => i.tip === "gider");
        } else if (seciliFiltre !== "hepsi") {
            filtrelenmisIslemler = cIslemler.filter(i => i.kategori.toLowerCase() === seciliFiltre);
        }

        const aramaEl = document.getElementById("islem-arama");
        const aramaMetni = aramaEl ? aramaEl.value.trim().toLocaleLowerCase("tr-TR") : "";

        if(aramaMetni) {
            filtrelenmisIslemler = filtrelenmisIslemler.filter(i => i.ad.toLocaleLowerCase("tr-TR").includes(aramaMetni) || (i.aciklama && i.aciklama.toLocaleLowerCase("tr-TR").includes(aramaMetni)));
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
                        <td class="tablo-metin-kisalt" title="${islem.ad}"><strong>${islem.ad}</strong></td>
                        <td class="tablo-metin-kisalt" title="${aciklamaMetni}" style="color: var(--text-muted);">${aciklamaMetni}</td>
                        <td><span class="badge ${rozetClass}">${islem.kategori}</span></td>
                        <td class="${renkClass}">${isaret}${islem.miktar} $</td>
                        <td>
                            <div style="display: flex; gap: 6px;">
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
                <td>${cuzdanAdi}</td>
                <td><strong>${islem.ad}</strong></td>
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

    veri.cuzdanlar = veri.cuzdanlar.filter(c => c.id !== id);
    veri.islemler = veri.islemler.filter(i => i.cuzdanId !== id);

    if (veri.aktifCuzdanId === id) {
        veri.aktifCuzdanId = veri.cuzdanlar[0].id;
    }

    verileriKaydet(veri);
    ekraniGuncelle();
}

function islemSil(id) {
    if (!confirm("Bu işlemi silmek istediğinize emin misiniz?")) return;

    const veri = verileriGetir();
    veri.islemler = veri.islemler.filter(islem => islem.id !== id);

    verileriKaydet(veri);
    ekraniGuncelle();
}

// İŞLEM DÜZENLEME FONKSİYONLARI
function islemDuzenleAc(id) {
    const veri = verileriGetir();
    const islem = veri.islemler.find(i => i.id === id);
    if (!islem) return;

    document.getElementById("duzenle-id").value = islem.id;
    document.getElementById("duzenle-ad").value = islem.ad;
    document.getElementById("duzenle-tarih").value = islem.tarih;
    document.getElementById("duzenle-aciklama").value = islem.aciklama || "";
    document.getElementById("duzenle-kategori").value = islem.kategori.toLowerCase();
    document.getElementById("duzenle-miktar").value = islem.miktar;

    document.getElementById("duzenle-modal").style.display = "flex";
}

function islemDuzenleKapat() {
    document.getElementById("duzenle-modal").style.display = "none";
}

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
        const index = veri.islemler.findIndex(i => i.id === id);

        if (index !== -1) {
            veri.islemler[index] = {
                ...veri.islemler[index],
                ad: ad,
                tarih: tarih,
                aciklama: aciklama,
                kategori: kategori.charAt(0).toUpperCase() + kategori.slice(1),
                tip: (kategori === "gelir") ? "gelir" : "gider",
                miktar: miktar
            };

            veri.islemler.sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
            verileriKaydet(veri);
            islemDuzenleKapat();
            ekraniGuncelle();
        }
    });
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
    kayitForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const adSoyad = document.getElementById("kayit-ad").value.trim();
        const eposta = document.getElementById("kayit-eposta").value.trim().toLowerCase();
        const sifre = document.getElementById("kayit-sifre").value;
        const sifreTekrarEl = document.getElementById("kayit-sifre-tekrar");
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
        if (sifre.length < 6) {
            hataGoster("Şifreniz en az 6 karakter olmalıdır.");
            return;
        }
        if (sifreTekrarEl && sifre !== sifreTekrarEl.value) {
            hataGoster("Girdiğiniz şifreler birbiriyle eşleşmiyor.");
            return;
        }

        const kullanicilar = kullanicilariGetir();
        if (kullanicilar.some(k => k.eposta === eposta)) {
            hataGoster("Bu e-posta adresi zaten kayıtlı.");
            return;
        }

        const yeniKullanici = {
            id: "usr_" + Date.now(),
            adSoyad: adSoyad,
            eposta: eposta,
            sifre: sifre
        };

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

    girisForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const eposta = document.getElementById("giris-eposta").value.trim().toLowerCase();
        const sifre = document.getElementById("giris-sifre").value;

        const kullanicilar = kullanicilariGetir();
        const bulunan = kullanicilar.find(k => k.eposta === eposta && k.sifre === sifre);

        if (!bulunan) {
            if (hataKutusu) {
                hataKutusu.style.color = "#dc2626";
                hataKutusu.textContent = "E-posta adresi veya şifre hatalı!";
            } else {
                alert("E-posta adresi veya şifre hatalı!");
            }
            return;
        }

        localStorage.setItem("butcex_aktif_kullanici", JSON.stringify({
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

    sifreSifirlaForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const epostaInput = document.getElementById("sifirla-eposta");
        const eposta = epostaInput.value.trim().toLowerCase();
        const mesajKutusu = document.getElementById("sifirla-mesaj");

        // 1. AŞAMA: Kayıtlı e-postayı kontrol et
        if (!dogrulananEposta) {
            const kullanicilar = kullanicilariGetir();
            const hesapVarMi = kullanicilar.some(k => k.eposta === eposta);

            if (!hesapVarMi) {
                mesajKutusu.style.color = "#dc2626";
                mesajKutusu.textContent = "Bu e-posta adresiyle kayıtlı bir hesap bulunamadı.";
                return;
            }

            dogrulananEposta = eposta;
            epostaInput.disabled = true;

            document.getElementById("yeni-sifre-alanlari").style.display = "block";
            document.getElementById("sifirla-yeni-sifre").required = true;
            document.getElementById("sifirla-yeni-sifre-tekrar").required = true;
            document.getElementById("sifirla-buton").textContent = "Şifreyi Güncelle";

            mesajKutusu.style.color = "#16a34a";
            mesajKutusu.textContent = "Hesap doğrulandı. Lütfen yeni şifrenizi belirleyin.";
            return;
        }

        // 2. AŞAMA: Yeni şifreyi doğrula ve localStorage üzerinde güncelle
        const yeniSifre = document.getElementById("sifirla-yeni-sifre").value;
        const yeniSifreTekrar = document.getElementById("sifirla-yeni-sifre-tekrar").value;

        if (yeniSifre.length < 6) {
            mesajKutusu.style.color = "#dc2626";
            mesajKutusu.textContent = "Yeni şifreniz en az 6 karakter olmalıdır.";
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
            kullanicilar[index].sifre = yeniSifre;
            kullanicilariKaydet(kullanicilar);
            window.location.href = "giris.html?sifre=guncellendi";
        }
    });
}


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

document.addEventListener("DOMContentLoaded", ekraniGuncelle);