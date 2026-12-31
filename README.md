# Mola Zili

Arkadaşını molaya çağır: tuşa basarsın, onun ekranında cam kırılır. Mac ve Windows'ta arka planda çalışır, açılışta kendiliğinden başlar.

## Kurulum

**Mac** (Terminal'e yapıştır):

```
curl -fsSL https://raw.githubusercontent.com/GITHUB_KULLANICI/mola-zili/main/kur.sh | bash
```

**Windows** (PowerShell'e yapıştır):

```
irm https://raw.githubusercontent.com/GITHUB_KULLANICI/mola-zili/main/kur.ps1 | iex
```

Güncellemek için aynı komutu yeniden çalıştır. Ayarların ve kanal kodun yerinde kalır.

İlk açılışta ayar penceresi gelir: adını yaz, kanal kodunu arkadaşınla paylaş (ikinizde aynı kod olmalı).

## Kullanım

- **Çağır:** Cmd + Shift + M (Windows: Ctrl + Shift + M) ya da fincan simgesi.
- **Efektler:** gerçek cam, yürüyen fincan, tam paket, kırık cam, sarsıntı, konfeti, siren.
- **Cevap:** Geliyorum / 5 dakika / Gelemem.
- **Rahatsız etme:** fincan menüsünden. Açıkken efekt oynamaz.
- **Esc:** efekti hemen kapatır.

## İzinler

- **Yerel ağ (Mac) / güvenlik duvarı (Windows):** aynı ağdaki bilgisayarlar doğrudan haberleşir (UDP 47811). İzin verilmezse çağrı internet üzerinden, ntfy.sh aktarma servisiyle gider.
- **Ekran kaydı (yalnızca Mac):** gerçek cam ve yürüyen fincan efektleri ekranın o anki görüntüsünü alıp onu kırar ya da iter. Görüntü bilgisayardan çıkmaz. İzin yokken bu efektlerin saydam sürümleri oynar. Uygulama her güncellemede yeniden imzalandığı için Mac bu izni güncellemeden sonra tekrar sorabilir.

## Geliştirme

```
npm install
npm start          # uygulamayı çalıştırır
npm run paketle    # dist/ altına Mac ve Windows zip'lerini üretir
```

`main` dalına her gönderimde GitHub Actions paketleri üretir ve yeni bir sürüm (Release) olarak yayınlar; kurulum komutları her zaman en son sürümü indirir. Kurulum komutlarının çalışması için deponun herkese açık (public) olması gerekir.

## Kaldırma

Mac: `curl -fsSL https://raw.githubusercontent.com/GITHUB_KULLANICI/mola-zili/main/kaldir.sh | bash`
Windows: `irm https://raw.githubusercontent.com/GITHUB_KULLANICI/mola-zili/main/kaldir.ps1 | iex`
