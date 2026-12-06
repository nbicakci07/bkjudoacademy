# ⚡ Bolt Performance Journal

## 2026-08-31 - Tab Seviyesinde Dynamic Code Splitting ve useMemo Optimizasyonu
**Learning:** Yönetim panellerindeki PDF (jspdf), Excel (xlsx), QR kod (qrcode) ve grafik (recharts) kütüphaneleri statik import edildiğinde açılış sayfasının ilk JavaScript boyutunu şişirir. Sekmeler React.lazy ile kod bölünmesine (code splitting) tabi tutulduğunda ana demet boyutu %70+ oranında hafifler. Ayrıca ciro ve churn riski gibi döngüsel hesaplamalar useMemo ile önbelleğe alındığında render performansı maksimize edilir.
**Action:** Büyük yönetim modüllerini daima `React.lazy()` ile yükleyin, render fallback için şık bir Suspense spinner kullanın ve veri filtreleme/toplama işlemlerini mutlaka `useMemo` ile stabilize edin.
