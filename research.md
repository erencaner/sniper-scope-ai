# Crypto Scam Detector Dashboard: Research & Best Practices

Bu döküman, kripto para dolandırıcılık tespit aracı (scam detector tool) dashboard'ları için yapılan derinlemesine araştırmanın özetini içerir. Odak noktası, kullanıcı güvenliğini sağlamak için en kritik 5 metrik ve kullanıcı arayüzü (UI) bölümleridir.

## En Önemli 5 Metrik (Top 5 Metrics)

Bir scam detector dashboard'unda kullanıcıya sunulması gereken, güvenilirliği belirleyen en hayati 5 veri noktası şunlardır:

1.  **Akıllı Sözleşme Güvenlik Skoru (Smart Contract Security Score)**
    *   **Neden Önemli?** Projenin temel kodunda "honeypot" (satış yasağı), gizli mint fonksiyonları veya ownership (sahiplik) durumu gibi kritik açıkların olup olmadığını gösterir.
    *   **Dashboard Sunumu:** 0-100 arası bir risk puanı veya "Güvenli / Şüpheli / Kritik Risk" etiketi.

2.  **Likidite Analizi (Liquidity Locking & Velocity)**
    *   **Neden Önemli?** "Rug pull" riskini en iyi gösteren metriklerden biridir. Likiditenin kilitli olup olmadığı, ne kadar süreyle kilitli olduğu ve ani likidite çekim hareketleri incelenmelidir.
    *   **Dashboard Sunumu:** Kilitli likidite oranı (%), kilit açılma tarihi ve havuzdaki ani değişim uyarıları.

3.  **Token Dağılımı ve Balina Konsantrasyonu (Top Holder Concentration)**
    *   **Neden Önemli?** Arzın büyük bir kısmının tek bir cüzdanda veya geliştirici ekibinin elinde olması, ani fiyat çakılmalarına (dump) zemin hazırlar.
    *   **Dashboard Sunumu:** En büyük 5-10 cüzdanın toplam arza oranı (%) ve bu cüzdanların hareket geçmişi.

4.  **Alım/Satım Vergileri (Buy/Sell Tax Rates)**
    *   **Neden Önemli?** Dolandırıcı projeler genellikle %99'a varan absürt satış vergileri koyarak yatırımcıların paralarını çekmesini engeller.
    *   **Dashboard Sunumu:** Buy Tax % ve Sell Tax % olarak net bir şekilde gösterilmeli. %10-15 üzeri değerler "Yüksek Risk" olarak işaretlenmelidir.

5.  **Simülasyon Sonuçları (Honeypot Check Status)**
    *   **Neden Önemli?** Kod okumanın ötesinde, gerçek bir alım-satım işleminin simüle edilerek işlemin başarılı olup olmayacağının (özellikle satışın mümkün olup olmadığının) test edilmesidir.
    *   **Dashboard Sunumu:** "Satılabilir (Sellable): EVET/HAYIR" şeklinde çok net bir durum bildirimi.

---

## En Kritik UI Bölümleri (Critical UI Sections)

Kullanıcının saniyeler içinde karar verebilmesi için dashboard şu 5 ana bölümden oluşmalıdır:

1.  **Risk Özeti Kartı (Hero Section - Risk Summary)**
    *   **İçerik:** Dev bir Güvenlik Puanı (örn: 85/100), renk kodlu bir durum göstergesi (Yeşil/Sarı/Kırmızı) ve "Güvenli" veya "Scam Tehlikesi" gibi net bir başlık.
    *   **Konum:** Sayfanın en üstünde, en dikkat çekici alanda.

2.  **Sözleşme Analiz Paneli (Contract Analysis Panel)**
    *   **İçerik:** Akıllı sözleşmedeki kritik fonksiyonların checklist'i.
        *   Ownership Renounced? (Sahiplikten vazgeçildi mi?)
        *   Mint Function? (Yeni token basılabilir mi?)
        *   Blacklist Function? (Kullanıcı engellenebilir mi?)
    *   **Tasarım:** Tik (✅) ve Çarpı (❌) ikonlarıyla hızlı taranabilir bir liste formatı.

3.  **Simülasyon ve Vergi Görselleştirmesi (Simulation & Tax Visualizer)**
    *   **İçerik:** Alım ve Satım vergilerinin görsel barlar ile gösterimi ve simüle edilmiş işlem sonucunda "Elinize geçecek tahmini tutar" bilgisi.
    *   **Amaç:** Kullanıcıya gizli vergileri somut bir şekilde göstermek.

4.  **Likidite ve Tokenomics Grafikleri (Liquidity & Tokenomics Charts)**
    *   **İçerik:**
        *   Likidite Kilit Durumu (Zaman çizelgesi veya kilit ikonu).
        *   Top Holders Pie Chart (Pasta grafiği): Dağılımın ne kadar merkezi olduğunu görselleştirmek için.

5.  **Canlı Piyasa Hareketleri ve Uyarılar (Live Market Feed & Alerts)**
    *   **İçerik:** Son işlemleri gösteren akan bir liste, ancak "anormal" işlemlerin (büyük satışlar, likidite çekimleri) highlight edildiği (parlatıldığı) bir yapı.
    *   **Özellik:** Sadece fiyatı değil, "Developer Action" (Geliştirici Hareketi) gibi şüpheli on-chain aktiviteleri anlık bildiren bir ticker.
