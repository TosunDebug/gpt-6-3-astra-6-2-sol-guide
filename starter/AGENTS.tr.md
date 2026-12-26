# [Proje adı]

Yalnız ajanın koddan çıkaramayacağı bilgiler. Geçerli olmayan satırları silin.

## Komutlar
- Çalıştır: `[komut]`
- Hedefli test: `[tek dosya veya modül için komut]`
- Tam kontrol, yalnız teslimden önce: `[komut]`

## Proje bilgileri
- [Doğruluk kaynağı nerede: şema, API sözleşmesi, tasarım değişkenleri]
- [Elle düzenlenmeyecek üretilmiş veya dış kaynaklı klasörler]
- [Ortam ayrıntısı: port, kabuk, açık olması gereken servis]

## Sınırlar
- Önce sor: [yayın, veritabanı geçişi, mesaj gönderme, veri silme, yeni bağımlılık]
- Asla: [`.env` içindeki sırları okuma veya yazdırma; diğer kesin sınırlar]
- Kullanıcının son mesajı bu dosyadan ve becerilerden üstündür.

## Alt ajanlar
- Varsayılan: işi kendin yap. Küçük veya sıralı işte alt ajan açma.
- Soru çok dosyayı veya birkaç bağımsız alanı taramayı gerektiriyorsa `explorer` aç.
- `implementer` yalnız kendi dosya kapsamı ve kontrolü olan parça için. Bir dosyaya tek yazar.
- [Yetki, para, veri, açık API] değiştiyse sonunda bir kez `reviewer` aç.
- Her alt ajana ver: hedef, dosya kapsamı, dokunulmayacaklar, koşulacak kontrol, rapor biçimi.
- Alt ajan raporu bir iddiadır. Diff'i oku ve kontrolü kendin yeniden koş.

## Bitti demek
- İstenen her madde teslim edildi veya nedeni yazılarak yapılmadı diye listelendi.
- Hedefli kontrol son düzenlemeden sonra koştu. Komutu ve sonucu göster.
- Koşulmayan her şey NOT_RUN diye yazıldı.
