# 💳 BütçeX - Kişisel Finans ve Çoklu Cüzdan Yönetim Paneli

**BütçeX**, kişisel gelir ve giderlerinizi, farklı cüzdanlarınızı ve bütçe hedeflerinizi herhangi bir sunucuya ihtiyaç duymadan, tamamen tarayıcınız (`localStorage`) üzerinden güvenle yönetmenizi sağlayan minimalist bir FinTech web uygulamasıdır.

<!-- YAYINDAN SONRA: bu satırı ve aşağıdaki kapanış satırını sil
**🔗 Canlı Demo:** https://iskaplan.github.io/ButceX/
-->

---

## 🚀 Öne Çıkan Özellikler

- **Çoklu Cüzdan (Multi-Wallet) Yönetimi:** Nakit, banka hesabı veya birikim cüzdanları oluşturma, geçiş yapma ve silme.
- **Dinamik Bakiye Hesaplama:** Gelir ve gider işlemlerine göre cüzdan bazlı ve genel toplam bakiyenin anlık güncellenmesi.
- **Kalıcı Veri Saklama:** Verilerin `localStorage` mimarisiyle sayfa yenilense dahi tarayıcıda korunması.
- **Responsive Tasarım:** Masaüstü, tablet ve mobil cihazlarla tam uyumlu esnek arayüz.
- **Kullanıcı Hesapları:** Kayıt, giriş, "Beni Hatırla", güvenlik sorusuyla şifre yenileme ve her hesaba özel veriler.
- **Tasarruf Hedefi:** Hedef belirleme, cüzdandan para aktarma ve geri çekme.
- **Gelişmiş Filtreleme:** Arama, sıralama, kategori ve tarih aralığına göre işlem listeleme.
- **Canlı Piyasa:** USD, EUR ve gram altın kurları; bağlantı yoksa son kaydedilen kurlar.
- **Karanlık Mod:** 6 sayfada da çalışan ve tercihi hatırlayan tema.

---

## 🛠️ Kullanılan Teknolojiler

- **HTML5** (Semantik sayfa yapısı)
- **CSS3** (Flexbox, Grid, Responsive Media Queries)
- **JavaScript (ES6+)** (DOM Manipülasyonu, `localStorage` State Yönetimi)
- **Web Crypto API** (Şifrelerin PBKDF2-SHA256 ile özetlenerek saklanması)
- **Currency API** (Canlı USD, EUR ve gram altın kurları)

---

## 📅 9 Haftalık Geliştirme Süreci

- [x] **Hafta 1:** Proje kapsamının belirlenmesi, renk paleti ve temel HTML/CSS sayfa iskeletlerinin oluşturulması
- [x] **Hafta 2:** Form sayfaları (`giris`, `kayit`, `butce_ekle`), özet kartları ve tablo tasarımları
- [x] **Hafta 3:** Mobil uyumluluk (Responsive), Sidebar yerleşimi ve Pre-Footer / Sticky Footer düzeni
- [x] **Hafta 4:** Çoklu cüzdan veri modelinin (`localStorage`) kurgulanması, dinamik cüzdan ekleme, seçme ve silme
- [x] **Hafta 5:** Gelir/gider filtreleme, işlem silme ve detaylı işlem yönetimi
- [x] **Hafta 6:** Oturum durumu kontrolü, cüzdan bazlı detaylı raporlama ve veri doğrulama
- [x] **Hafta 7:** Harici finans API entegrasyonu ile Sidebar üzerinden canlı USD, EUR ve Gram Altın takibi
- [x] **Hafta 8:** Kullanıcı deneyimi (UX) iyileştirmeleri ve şifre güvenliği
- [ ] **Hafta 9:** Son testler, hata ayıklama, GitHub Pages yayını ve proje sunumu

---

## ▶️ Nasıl Çalıştırılır?

**BütçeX**, tamamen istemci taraflı (HTML5, CSS3, Vanilla JS) çalıştığı için harici bir veritabanına, sunucu kurulumuna veya paket yöneticisine (`npm`, `node.js` vb.) ihtiyaç duymaz. Projeyi bilgisayarınızda iki farklı yöntemle çalıştırabilirsiniz:

### 1. Adım: Projeyi Bilgisayarınıza İndirin

- **Git ile Klonlama:**
  ```bash
  git clone https://github.com/iskaplan/ButceX.git
  cd ButceX
  ```
- **ZIP Olarak İndirme:** Sağ üstteki yeşil **`<> Code`** butonuna tıklayıp **`Download ZIP`** seçeneği ile indirin ve klasöre çıkartın.

---

### 2. Adım: Uygulamayı Başlatın

#### Seçenek A: Visual Studio Code + Live Server (Önerilen)
1. Proje klasörünü **Visual Studio Code** ile açın (`code .`).
2. Sol menüdeki **Extensions** (`Ctrl + Shift + X`) sekmesinden **Live Server** (Ritwick Dey) eklentisinin kurulu olduğundan emin olun.
3. `Hafta 9/src/html/index.html` dosyasına sağ tıklayıp **"Open with Live Server"** seçeneğine tıklayın.
4. Uygulama tarayıcınızda `http://127.0.0.1:5500/Hafta%209/src/html/index.html` adresinde otomatik olarak açılacaktır.

#### Seçenek B: Doğrudan Tarayıcıda Açma (Kurulumsuz)
1. İndirdiğiniz proje klasöründe `Hafta 9/src/html` klasörüne girin.
2. `index.html` dosyasına çift tıklayarak Chrome, Edge veya Firefox tarayıcınızda doğrudan açın.

---

Drive Link: https://drive.google.com/drive/folders/1RuvDwFMglHM8Dc6kL1_jH4huqdKUcz_h?usp=drive_link
