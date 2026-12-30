# GPT-6.3 Astra yönetici, GPT-6.2 Sol işçi: Codex rehberi

[English](README.md)

Codex'i ana ajan olarak GPT-6.3 Astra, alt ajan olarak GPT-6.2 Sol ile çalıştırma: ne zaman devredilir, hangi efor seçilir, sonuç nasıl kabul edilir ve Codex'in her biri için hangi modeli kaydettiği nasıl görülür. Bu bölüşüm bizim önerimizdir, OpenAI'ın resmî reçetesi değildir.

**Codex 0.177.0 veya üstü gerekir.** Son kontrol: 2026-12-26, 0.180.0 ile.

## Üç kullanım yolu

1. **Okuyun:** [GUIDE.tr.md](GUIDE.tr.md).
2. **Modelinize verin:** `GUIDE.tr.md` dosyasını veya depo bağlantısını ekleyip aşağıdaki promptu yapıştırın.
3. **Dosyaları kopyalayın:** [starter/](starter/), [rehberin 3. bölümüne](GUIDE.tr.md#3-kurulum) göre.

```text
https://github.com/TosunDebug/gpt-6-3-astra-6-2-sol-guide deposundan bazı parçaları almak istiyorum.
Önce kurulumumu rehberin kendi denetimleriyle ölç: 3. bölümdeki sürüm şartı ve geçmiş
alt ajan çalışmam varsa 6. bölümdeki model denetimi. Model çağıran komuttan önce sor.
Sonra starter/ klasörünü dosya dosya bendeki karşılığıyla karşılaştır. Fark olan yerde
uygulayacağın yamayı aynen yaz ve neyin farklı davranacağını söyle. Yamaları numarala,
seçimi bana bırak. Ben seçene kadar hiçbir şey yazma ve sırları ekrana getirme.
Seçtiklerimde önce aslını sakla, değerlerimin yerine koyma, üstüne ekle ve her dosyayı
geri getiren komutu en sonda ver.
Proje kurallarını rehberdeki örnek metinden değil, depomdan ve benden al.
```

## Neler denendi, neler denenmedi

Windows'ta Codex 0.180.0 ve boş bir Codex klasörüyle, model çağrısı yapmadan denenenler:

- hazır ayar `config.toml` olarak ajan dosyalarıyla kurulduğunda `codex doctor --json` içinde `config.load` ok; bilinmeyen anahtarı ve bozuk ajan dosyasını da bildiriyor;
- `codex exec --profile astra-sol --strict-config`, profil dosyasındaki yanlış yazılmış anahtarı reddediyor (`doctor` o dosyayı okumuyor);
- `codex execpolicy check` örnek kurallarda beklenen kararı veriyor;
- model kontrol betiği sentetik dosyalarla testini geçiyor ([starter/check-subagent-model.test.mjs](starter/check-subagent-model.test.mjs));
- 3.2 bölümündeki bash ve PowerShell kopyalama komutları, var olan dosyanın üzerine yazmadan.

Windows'ta Codex 0.171.0 ile bir canlı deneme: geçici depoda `codex exec --sandbox workspace-write`, ajan dosyaları deponun `.codex/agents` klasöründe, varsayılan alt ajan modeli `-c` ile. 0.171.0 Astra 6.3'ü desteklemediği için ana ajan gpt-6.2-astra, low efordaydı.

- `explorer` gpt-6.2-sol/low, `implementer` gpt-6.2-sol/medium olarak açıldı;
- model kontrol betiği gerçek oturum dosyalarını okudu, ikisine de OK verdi ve 0 koduyla çıktı;
- `implementer` yamayı hazırlayıp ana ajana gönderdi, dosyaya ana ajan yazdı; değişen tek dosya `src/cart.mjs` oldu.

Denenmeyenler:

- Astra 6.3 ile çalışma;
- 0.180.0 ile model çağrısı;
- profil dosyasıyla açılmış canlı oturum;
- `reviewer` ajanı;
- kuralların canlı oturumdaki etkisi;
- macOS ve Linux;
- maliyet, hız veya kalite karşılaştırması. Böyle bir ölçüm yapmadık.

## İçindekiler

| Dosya | Ne işe yarar |
|---|---|
| [GUIDE.md](GUIDE.md) / [GUIDE.tr.md](GUIDE.tr.md) | Rehber, İngilizce ve Türkçe |
| [starter/config.toml](starter/config.toml) | Profil: modeller, efor, sandbox, alt ajan varsayılanları |
| [starter/agents/](starter/agents/) | `explorer`, `implementer`, `reviewer` |
| [starter/rules/default.rules](starter/rules/default.rules) | Örnek komut kuralları |
| [starter/AGENTS.md](starter/AGENTS.md) / [AGENTS.tr.md](starter/AGENTS.tr.md) | Kısa proje yönergesi şablonu |
| [starter/SPEC.md](starter/SPEC.md) | Görev ve kabul şablonu (İngilizce) |
| [starter/check-subagent-model.mjs](starter/check-subagent-model.mjs) | Her alt ajanın kullandığı model ve efor (Node, bağımlılıksız) |

## Kaynaklar ve teşekkür

Bilgilerin kaynak bağlantıları rehberin içindedir. Topluluk depolarından alınan fikirler [10. bölümde](GUIDE.tr.md#10-kaynaklar) anılır.

İlgili: [Claude Opus 5.6 ve Sonnet 5.6 rehberi](https://github.com/TosunDebug/opus-5-6-sonnet-5-6-guide).

Bu rehber yapay zekâ yardımıyla hazırlandı.

## Ücretli tamamlayıcı

[Codex Audit](https://tools.webboss.com.tr/tr/tools/codex-audit) bu projeden ayrı, ücretli bir üründür. AGENTS.md, config.toml, ajan ve beceri dosyalarını yükle. Çelişen kuralları, ölü yolları, geniş izinleri ve token yükünü satır satır gör. Satış henüz açılmadı. Bu depo ücretsiz ve MIT lisanslı kalır.

## Lisans

[MIT](LICENSE)
