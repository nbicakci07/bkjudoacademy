# 🛡️ Sentinel Security Journal

## 2026-08-31 - Sırların Koddan Temizlenmesi ve HTTP Güvenlik Başlıkları & Magic Bytes Koruması
**Vulnerability:** Kod tabanında fallback bağlantı parametreleri ve dosya yüklemede MIME-type manipülasyonu riski ile eksik güvenlik başlıkları.
**Learning:** Kod içerisindeki varsayılan / fallback veritabanı şifreleri git veya derleme çıktılarında düz metin olarak açığa çıkabilir. Ayrıca dosya uzantısına güvenmek yerine yüklenen ikili verinin sihirli baytlarını (magic bytes) doğrulamak uzaktan kod çalıştırma (RCE) ve sunucu güvenliği açısından gereklidir.
**Prevention:** Her zaman `process.env` ortam değişkenlerini zorunlu kılın, Express sunucusuna güvenlik başlıkları (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`) ekleyin ve dosya yükleme tamponlarını başlık imzaları ile doğrulayın.
