# 💳 BütçeX - Kişisel Finans ve Çoklu Cüzdan Yönetim Paneli

**BütçeX**, kişisel gelir ve giderlerinizi, farklı cüzdanlarınızı ve bütçe hedeflerinizi herhangi bir sunucuya ihtiyaç duymadan, tamamen tarayıcınız (`localStorage`) üzerinden güvenle yönetmenizi sağlayan minimalist bir FinTech web uygulamasıdır.

---

## 🚀 Öne Çıkan Özellikler

- **Çoklu Cüzdan (Multi-Wallet) Yönetimi:** Nakit, banka hesabı veya birikim cüzdanları oluşturma, geçiş yapma ve silme.
- **Dinamik Bakiye Hesaplama:** Gelir ve gider işlemlerine göre cüzdan bazlı ve genel toplam bakiyenin anlık güncellenmesi.
- **Kalıcı Veri Saklama:** Verilerin `localStorage` mimarisiyle sayfa yenilense dahi tarayıcıda korunması.
- **Responsive Tasarım:** Masaüstü, tablet ve mobil cihazlarla tam uyumlu esnek arayüz.

---

## 🛠️ Kullanılan Teknolojiler

- **HTML5** (Semantik sayfa yapısı)
- **CSS3** (Flexbox, Grid, Responsive Media Queries)
- **JavaScript (ES6+)** (DOM Manipülasyonu, `localStorage` State Yönetimi)

---

## 📅 9 Haftalık Geliştirme Süreci

- [x] **Hafta 1:** Proje kapsamının belirlenmesi, renk paleti ve temel HTML/CSS sayfa iskeletlerinin oluşturulması
- [x] **Hafta 2:** Form sayfaları (`giris`, `kayit`, `butce_ekle`), özet kartları ve tablo tasarımları
- [x] **Hafta 3:** Mobil uyumluluk (Responsive), Sidebar yerleşimi ve Pre-Footer / Sticky Footer düzeni
- [x] **Hafta 4:** Çoklu cüzdan veri modelinin (`localStorage`) kurgulanması, dinamik cüzdan ekleme, seçme ve silme
- [x] **Hafta 5:** Gelir/gider filtreleme, işlem silme ve detaylı işlem yönetimi
- [ ] **Hafta 6:** Oturum durumu kontrolü, cüzdan bazlı detaylı raporlama ve veri doğrulama
- [ ] **Hafta 7:** Harici finans API entegrasyonu ile Sidebar üzerinden canlı USD, EUR ve Gram Altın takibi
- [ ] **Hafta 8:** Harcama analitiği, kategori dağılım grafikleri ve kullanıcı deneyimi (UX) iyileştirmeleri
- [ ] **Hafta 9:** Son testler, hata ayıklama, GitHub Pages yayını ve proje sunumu

---

## ▶️ Nasıl Çalıştırılır?

**BütçeX**, tamamen istemci taraflı (HTML5, CSS3, Vanilla JS) çalıştığı için harici bir veritabanına, sunucu kurulumuna veya paket yöneticisine (`npm`, `node.js` vb.) ihtiyaç duymaz. Projeyi bilgisayarınızda üç farklı yöntemle çalıştırabilirsiniz:

### 1. Adım: Projeyi Bilgisayarınıza İndirin

- **Git ile Klonlama:**
  ```bash
  git clone [https://github.com/iskaplan/ButceX.git](https://github.com/iskaplan/ButceX.git)
  cd ButceX
  ```
- **ZIP Olarak İndirme:** Sağ üstteki yeşil **`<> Code`** butonuna tıklayıp **`Download ZIP`** seçeneği ile indirin ve klasöre çıkartın.

---

### 2. Adım: Uygulamayı Başlatın

#### Seçenek A: Visual Studio Code + Live Server (Önerilen)
1. Proje klasörünü **Visual Studio Code** ile açın (`code .`).
2. Sol menüdeki **Extensions** (`Ctrl + Shift + X`) sekmesinden **Live Server** (Ritwick Dey) eklentisinin kurulu olduğundan emin olun.
3. `index.html` veya `butceler.html` dosyasına sağ tıklayıp **"Open with Live Server"** seçeneğine tıklayın (veya sağ alt köşedeki **`Go Live`** butonuna basın).
4. Uygulama tarayıcınızda `http://127.0.0.1:5500/index.html` adresinde otomatik olarak açılacaktır.

#### Seçenek B: Doğrudan Tarayıcıda Açma (Kurulumsuz)
1. İndirdiğiniz proje klasörünün içine girin.
2. `index.html` dosyasına çift tıklayarak Chrome, Edge veya Firefox tarayıcınızda doğrudan açın. _(Tüm `localStorage` fonksiyonları yerel dosya sisteminde de sorunsuz çalışır.)_

---

### 💡 Kullanım ve Test İpuçları

- **Varsayılan Cüzdanlar:** Uygulama ilk açıldığında test edebilmeniz için otomatik olarak **Nakit Cüzdan (3.500 $)** ve **Banka Hesabı (7.000 $)** oluşturur.
- **Verileri Sıfırlama:** Tüm test verilerini silip uygulamayı ilk kez açıyormuş gibi görmek için tarayıcıda **`F12` (İncele) $\rightarrow$ Application $\rightarrow$ Local Storage** bölümünden `butcex_verileri` anahtarını silebilir ve sayfayı yenileyebilirsiniz.

---

Drive Link: https://drive.google.com/drive/folders/1RuvDwFMglHM8Dc6kL1_jH4huqdKUcz_h?usp=drive_link
