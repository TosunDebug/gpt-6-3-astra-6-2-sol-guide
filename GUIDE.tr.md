# GPT-6.3 Astra yönetici, GPT-6.2 Sol işçi: rehber

[English](GUIDE.md) · [README](README.tr.md)

2026-12-26 tarihinde Codex 0.180.0 ile kontrol edildi. Kullanılan etiketler:

- **Resmî**: OpenAI belgesinde yazıyor veya Codex kaynak kodunda görülüyor. Yanında bağlantısı var.
- **Topluluk**: herkese açık bir depodan alınan fikir.
- **Bizim önerimiz**: kendi yargımız. Ölçülmedi.

**Astra ile Sol'un böyle bölüştürülmesi resmî bir reçete değil.** Resmî başlangıç noktası, alt ajanın ana ajanla aynı model ve eforu kullanmasıdır; Sol da günlük ajanlar için uygun görülür ([subagents]). Astra'nın yönetip Sol'un çalışması **Bizim önerimiz**.

## 1. Bir dakikada

| İş | Kim | Efor | Etiket |
|---|---|---|---|
| İsteği anlamak, planlamak, karar vermek, teslimi kabul etmek | Astra (ana) | medium; zor tasarımda high | Bizim önerimiz |
| Küçük veya sıralı değişiklik | Yalnız Astra, alt ajan yok | medium | Bizim önerimiz |
| Çok dosyada arama, bilgi toplama | Sol `explorer` | low | Bizim önerimiz |
| Kendi dosyaları ve kontrolü olan sınırlı değişiklik | Sol `implementer` | medium | Bizim önerimiz |
| Riskli diff'i yeni bir gözle inceleme | Sol `reviewer` | high | İnceleme ajanında high Resmî ([subagents]) |
| Birkaç servise yayılan arıza | Astra (ana) | high veya xhigh | Astra için Resmî kullanım örneği ([subagents], [codex-prompting]) |

Bu rehberde Astra için `high` veya `xhigh` geçen yerlerde planınız bu seçeneği sunmayabilir: modeller sayfasına göre Plus planında ChatGPT uygulaması ve web seçicisinde Astra için yalnız Light ve Medium vardır ([models]). CLI'da `/model` ile bakın.

Fiyat ve limitler, 2026-12-26 tarihinde bakıldı (sık değişir; bu rehberde yalnız burada yazıyor):

| | gpt-6.3-astra | gpt-6.2-sol | Kaynak |
|---|---|---|---|
| API fiyatı, 1M token: girdi / önbellekli / çıktı | $8 / $0.40 / $40 | $2 / $0.10 / $10 | [astra], [sol] |
| Codex kredisi, 1M token | 200 / 10 / 1000 | 50 / 2.5 / 250 | [pricing] |
| 5 saatte yerel mesaj, Plus (tahmin) | 18-150 | 17-180 | [pricing] |
| Codex'te varsayılan / en büyük bağlam | 272K / 872K | 500K / 872K | [catalog] |

272K girdiyi aşan API isteklerinde girdi 2 kat, çıktı 1,5 kat ücretlenir ([astra], [sol]). Token fiyatının düşük olması işin daha ucuza çıkacağını göstermez. Nasıl bakacağınız 9. bölümde.

## 2. Alt ajan ne zaman açılır

Varsayılan tek ajandır. **Bizim önerimiz.** Her alt ajan kendi model ve araç işini yapar; bu yüzden alt ajanlı çalışma, benzer tek ajanlı çalışmadan daha fazla token harcar (**Resmî**, [subagents]). Harcanan aynı kotadan düşer.

Şu durumlarda açmayın:

- değişiklik küçükse veya dosya ile satırı zaten biliyorsanız;
- ikinci adım birincinin sonucunu bekliyorsa;
- iki ajan aynı dosyaya yazacaksa;
- işi anlatmak, yapmak kadar sürüyorsa;
- kota azaldıysa.

Şu durumlarda açın:

- birbirinden bağımsız birkaç soru çok dosya okumayı gerektiriyorsa;
- test veya log çıktısı ana bağlamı dolduracaksa ([subagents]);
- işin bir parçasının kendi dosyaları ve kendi kontrolü varsa;
- riskli bir diff'i onu yazmamış birinin okuması gerekiyorsa (**Topluluk**, [obra/superpowers]).

Codex alt ajanı doğrudan istek üzerine veya `AGENTS.md` ya da bir skill söylediğinde açar; `ultra` eforunda kendiliğinden devreder ([subagents]). GPT-6 Astra rehberi modelin istediğinizden az devredebileceğini belirtir ve ne zaman devredeceğini yazmanızı önerir ([gpt6-guide]). Bu gözlem önceki bir Astra sürümüne aittir. Kural [AGENTS şablonunda](starter/AGENTS.tr.md) yazılı.

## 3. Kurulum

### 3.1 Sürüm

Astra 6.3 için Codex 0.177.0 veya üstü, Sol 6.2 için 0.166.0 veya üstü gerekir ([catalog]). Bu rehber 0.180.0 ile kontrol edildi ([release]). Kurma ve güncelleme için [cli]; örneğin:

```bash
npm install -g @openai/codex
codex --version
```

Modelleri görüp görmemeniz planınıza ve çalışma alanınıza da bağlıdır ([models]).

### 3.2 Üzerine yazmadan kurma

**Bizim önerimiz:** dosyaları kendi ayarınızın yanına ekleyin, yerine koymayın. Önce hedef dosyaların var olup olmadığına bakın.

```bash
# macOS, Linux, Git Bash. Bu deponun klasöründe çalıştırın.
H="${CODEX_HOME:-$HOME/.codex}"
mkdir -p "$H/agents" "$H/rules"
cp -n starter/config.toml   "$H/astra-sol.config.toml"
cp -n starter/agents/*.toml "$H/agents/"
cp -n starter/rules/default.rules "$H/rules/astra-sol.rules"
codex --profile astra-sol
```

```powershell
$H = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { "$HOME\.codex" }
New-Item -ItemType Directory -Force "$H\agents", "$H\rules" | Out-Null
$copy = @{ 'starter\config.toml' = "$H\astra-sol.config.toml"; 'starter\rules\default.rules' = "$H\rules\astra-sol.rules" }
Get-ChildItem starter\agents\*.toml | ForEach-Object { $copy[$_.FullName] = "$H\agents\$($_.Name)" }
$copy.GetEnumerator() | ForEach-Object { if (Test-Path $_.Value) { "zaten var, elle birleştirin: $($_.Value)" } else { Copy-Item $_.Key $_.Value } }
codex --profile astra-sol
```

- Profil dosyası yalnız `--profile` verdiğinizde `config.toml` üstüne eklenir ([config-adv]). Bayrak verilmezse bu profil dosyası yüklenmez. Aşağıda kurulan global ajan dosyaları ve kurallar yine geçerlidir.
- Ajan dosyaları ve kurallar profile **dahil değildir**, her oturumda geçerlidir. `explorer` adlı dosya yerleşik `explorer` ajanının yerine geçer ([subagents]).
- Ajan dosyaları projenin `.codex/agents` klasöründe de durabilir. Codex projenin `.codex/` katmanlarını yalnız projeye güveniyorsanız yükler ([config-basic]).
- [AGENTS şablonunu](starter/AGENTS.tr.md) projenizde `AGENTS.md` yoksa bu adla kopyalayın. Varsa gereken bölümleri ekleyin.
- **Geri alma:** eklediğiniz dosyaları silin. `config.toml` içine birleştirdiyseniz düzenlemeden önce `config.toml.bak` kopyası alın ve geri dönerken onu kullanın.
- Elle birleştirirken üst düzey anahtarlar ilk `[tablo]` satırının üstünde kalmalı, aynı tablo iki kez yazılmamalı.

### 3.3 Model ve efor

Codex iki model için de varsayılan eforu `low` olarak listeler ([catalog]). Eforu açıkça yazın. Sol dahil 6.2 ailesi için resmî öneri, yeni bir entegrasyona `medium` ile başlamaktır ([family-guide]). Astra 6.3 rehberi ise geçişte mevcut eforunuzu korumanızı söyler ([astra-guide]); Astra için `medium` **Bizim önerimiz**. `[agents].default_subagent_model` önemlidir, çünkü ajan açma aracı modele, siz başka model istemedikçe `model` alanını boş bırakmasını söyler ([spec-src], [child-src]).

Alt ajanda öncelik sırası: ajan dosyası, sonra açılışta verilen değer, sonra `[agents]` varsayılanı, sonra ana ajan ([subagents]).

### 3.4 Sandbox ve onaylar

- `sandbox_mode = "workspace-write"` ile `approval_policy = "on-request"` yazmayı çalışma alanında tutar, dışına çıkmadan önce sorar ([security]).
- `danger-full-access` ile `never` ikilisini günlük varsayılan yapmayın. **Bizim önerimiz.**
- `approvals_reviewer` değerini kendiniz yazın. 0.180.0'dan itibaren uygun `workspace-write` oturumları varsayılan olarak otomatik incelemeye gider ([release]). Yapılandırma başvurusu ise ayarlanmadıkça CLI'ın `user` kullandığını söylemeye devam ediyor ([config-ref]). İkisi çelişiyor; istediğiniz değeri yazın.
- `sandbox_mode` ile `default_permissions` birlikte kullanılmaz. `sandbox_mode` herhangi bir katmanda varsa eski ayarlar geçerli olur ([permissions]). İzin profili kullanıyorsanız hazır dosyadan `sandbox_mode` ve `[sandbox_workspace_write]` satırlarını çıkarın.
- Alt ajanlar ana ajanın sandbox ve onay ayarını devralır. Ajan dosyası bunları değiştiremez ([subagents]).

### 3.5 Ayarın yüklendiğini kontrol edin

```bash
codex exec --profile astra-sol --strict-config "hi"   # bilinmeyen anahtarda dosya ve satır vererek durur
codex doctor --json                                     # checks."config.load": yalnız config.toml ve ajan dosyaları
```

Profil dosyasının kontrolü ilk komuttur: `codex doctor`, `astra-sol.config.toml` dosyasını okumaz ve `--profile` seçeneğini reddeder. Ayar geçerliyse bu komut modeli çağırır ve kota harcar. Ayarı `config.toml` içine birleştirdiyseniz `--profile astra-sol` kısmını çıkarın.

0.180.0'da bilinmeyen anahtar veya bozuk ajan dosyası normal açılışı durdurmaz. Başlangıç uyarısıyla yok sayılır; yani `reviewer.toml` bozuksa o inceleyiciyi almıyorsunuz. `doctor`, `config.toml` ile ajan dosyalarını denetler. Giriş ve ağ dahil herhangi bir kontrol başarısızsa 1 koduyla çıkar; bu yüzden çıkış koduna değil `config.load` girdisine bakın.

### 3.6 Eski ve kaldırılmış ayarlar

| Eski | Yeni durum | Kaynak |
|---|---|---|
| `profile = "x"`, `[profiles.x]` | her profil ayrı dosya: `x.config.toml` | [config-adv] |
| `approval_policy = "untrusted"` | desteklenmiyor | [config-ref] |
| `approval_policy = "on-failure"` | kullanımdan kalkıyor; `on-request` veya `never` | [config-ref] |
| `codex exec --full-auto` | kaldırıldı; `--sandbox workspace-write` | [exec] |
| `codex mcp-server` | kaldırıldı; app server | [mcp-removed] |
| `experimental_instructions_file` | `model_instructions_file` | [config-ref] |
| `features.web_search*`, `features.codex_hooks` | kullanımdan kalkan takma adlar | [config-basic], [config-ref] |
| `agents.max_threads` | `max_concurrent_threads_per_session` için eski ad | [subagents] |
| `agents.max_depth` | yalnız eski çoklu ajan sürümünde; bu modeller yenisini kullanır | [schema], [catalog] |
| özel promptlar | skills | [prompts-old], [skills] |

## 4. Yaşam döngüsü

Her aşama aynı kalıptadır. Satırda Resmî etiketi yoksa anlatılan **Bizim önerimiz**. Promptlardaki köşeli parantezleri doldurun.

### 4.1 Kurulum

- **Ne zaman:** Bir depodaki ilk oturum.
- **Ana ajan:** Kısa bir `AGENTS.md` yazar; `/init` taslak çıkarır ([best-practices]).
- **Alt ajan:** Yok.
- **Efor:** medium.
- **Bitti ölçütü:** İçindeki komutları çalıştırıp gördünüz.
- **Sık hata:** Kodda zaten görüleni tekrar eden uzun dosya.

```text
Depoyu oku ve 40 satırın altında bir AGENTS.md öner. Yalnız koddan çıkaramayacağın bilgileri yaz: komutlar, sınırlar, ortam ayrıntıları. Tahminlerini tahmin diye işaretle. Yazmadan önce bana göster.
```

### 4.2 Keşif

- **Ne zaman:** Davranışın nerede olduğunu bilmiyorsunuz.
- **Ana ajan:** Soruları belirler, kritik dosyaları kendisi okur.
- **Alt ajan:** Her bağımsız alan için bir `explorer`. Paralel okuma işi önerilen kullanımdır (Resmî, [subagents]).
- **Efor:** alt ajan low.
- **Bitti ölçütü:** Her iddianın açıp baktığınız bir dosyası ve satırı var.
- **Sık hata:** "Böyle bir şey yok" diyen özete güvenmek.

```text
Şu soruların her biri için bir explorer aç: [s1], [s2]. Her biri dosya yolu ve satır numarasıyla dönsün, neye bakmadığını da yazsın. Hepsini bekle, cevap vermeden önce belirleyici dosyaları kendin aç.
```

### 4.3 Gereksinim ve plan

- **Ne zaman:** İş belirsiz, büyük veya geri alınması zor.
- **Ana ajan:** `/plan` kullanır, soru sorar, [SPEC.md](starter/SPEC.md) doldurur. Zor işte önce plan Resmî öneridir ([best-practices]).
- **Alt ajan:** Yok.
- **Efor:** zor tasarımda ana ajan high.
- **Bitti ölçütü:** İstenen her madde sınanabilir ve bir kontrolü var.
- **Sık hata:** Bir maddeyi haber vermeden düşüren plan.

```text
Henüz kod yazma. Belirsiz olanları bana sor, sonra SPEC.md dosyasını doldur: hedef, numaralı istek listesi, kapsam, kısıtlar, kontrol komutu, ne zaman durup soracağın.
```

### 4.4 Uygulama

- **Ne zaman:** Görev tanımı üzerinde anlaşıldı.
- **Ana ajan:** İşi kendisi yapar veya dosyaları ayrı olan parçaları dağıtıp her diff'i inceler.
- **Alt ajan:** Yalnız kendi dosyaları olan parçaya `implementer`. Paralel yazma çakışmayı artırır (Resmî, [subagents]).
- **Efor:** medium.
- **Bitti ölçütü:** Bütün maddeler yapıldı veya yapılmadı diye listelendi, hedefli kontrol geçiyor.
- **Sık hata:** İki ajanın aynı dosyayı düzenlemesi.

```text
SPEC.md işini uygula. İki parça hiçbir dosyayı paylaşmıyorsa devret, aksi halde kendin yap. Devredersen her implementer'a hedefi, dosyalarını, dokunmayacaklarını, kontrolü ve rapor biçimini ver. Kabul etmeden önce her diff'i oku.
```

### 4.5 Hata ayıklama

- **Ne zaman:** Bir şey bozuk ve nedeni bilinmiyor.
- **Ana ajan:** Hatayı yeniden üretir, nedeni bulur, düzeltir. Düzeltmenin tek sahibi olur.
- **Alt ajan:** Ayrı şüphelileri izlemek için `explorer`.
- **Efor:** ana ajan high; birkaç neden etkileşiyorsa xhigh (Resmî, [codex-prompting]).
- **Bitti ölçütü:** Yeniden üretme düzeltmeden önce başarısız, sonra başarılı.
- **Sık hata:** Belirtiyi tek bir çağıranda yamamak.

```text
Önce [belirti] hatasını yeniden üret. Kök nedeni bul ve düzenlemeden önce kanıtını göster. Ortak kod yolunda düzelt ve diğer çağıranlara bak. İki düzeltme başarısız olursa dur ve ne öğrendiğini söyle.
```

### 4.6 Test ve doğrulama

- **Ne zaman:** Son düzenlemeden sonra.
- **Ana ajan:** Hedefli kontrolü kendisi çalıştırır ve çıktıyı okur.
- **Alt ajan:** İsteğe bağlı: uzun test için alt ajan, böylece log ana bağlama girmez ([subagents]).
- **Efor:** medium.
- **Bitti ölçütü:** Komut ve sonuç son düzenlemeden sonraya ait.
- **Sık hata:** Çıktı yerine "çalışması lazım" demek.

```text
Değişeni kapsayan kontrolleri çalıştır. Komutu, çıkış kodunu ve hata satırlarını aynen ver. Çalıştırmadığın her şey NOT_RUN. Kodun yaptığını aynen tekrarlayan test ekleme.
```

### 4.7 İnceleme

- **Ne zaman:** Birleştirmeden önce, değişiklik yetki, para, veri veya açık API'ye dokunuyorsa.
- **Ana ajan:** Diff'i ve gereksinimleri verir, sonra her bulguyu doğrular.
- **Alt ajan:** Sizin sonucunuzu bilmeyen yeni bir `reviewer`. Yerleşik seçenek `/review`, modeli `review_model` belirler ([review], [config-ref]). GitHub üzerinde `@codex review` yazarak da istenir ([github]).
- **Efor:** reviewer high.
- **Bitti ölçütü:** Her bulgu düzeltildi veya gerekçesiyle reddedildi.
- **Sık hata:** Bir şey çıkana kadar inceleme turu açmak.

```text
Bir reviewer aç. Ona görüşünü değil diff'i ve SPEC.md dosyasını ver. Her bulguyu kodda kontrol et, sonra ya düzelt ya neden yanlış olduğunu yaz.
```

Codex 0.180.0 için `codex --profile astra-sol review --uncommitted --effort high` kaydedilmemiş değişiklikleri yerleşik inceleme yoluyla inceler. Başlangıç profili `review_model` değerini Astra yapar. Ayrı `reviewer` alt ajanı Sol ve high efor kullanır. Her iki model çağrısı kota tüketir. Önce kurulu CLI sürümünü ve erişilebilir modelleri kontrol edin ([release], [config-ref]).

### 4.8 Commit, PR, CI

- **Ne zaman:** Değişiklik doğrulandı ve kayda geçecek.
- **Ana ajan:** Commit ve PR metnini gerçek diff'ten yazar.
- **Alt ajan:** Yok.
- **Efor:** low veya medium.
- **Bitti ölçütü:** CI geçti ve ilgisiz dosya girmedi.
- **Sık hata:** Kirli çalışma ağacında her şeyi sahnelemek. CI'da en az yetkiyi kullanın, API anahtarını yalnız Codex adımına verin ([exec], [action]).

```text
git status ve diff özetini göster. Ne değiştiğini, nasıl kontrol edildiğini ve neyin kontrol edilmediğini söyleyen commit mesajı ve PR metni öner. Ben söylemeden commit veya push yapma.
```

### 4.9 Yayın

- **Ne zaman:** Yalnız siz istediğinizde.
- **Ana ajan:** Adımları, yedeği ve geri dönüşü hazırlar; yalnız onayınızla uygular.
- **Alt ajan:** Yok.
- **Efor:** high.
- **Bitti ölçütü:** Yayın sonrası kontrol çalıştı ve çıktısı gösterildi.
- **Sık hata:** Geçen derlemeyi çalışan yayın saymak. Bu aşamaya özel resmî Codex yönergesi bulamadık.

```text
[sürüm] yayınını hazırla: adımlar, yedek, geri dönüş, yayın sonrası kontrol. Yayımlayan, veri taşıyan veya geri alınamayan her adımdan önce dur.
```

### 4.10 Bakım

- **Ne zaman:** Bağımlılık güncellemeleri, düzenli kontroller, tekrar eden sürtünme.
- **Ana ajan:** Küçük ve ayrı değişiklikler yapar; tekrar eden hatadan sonra `AGENTS.md` dosyasını iyileştirir ([best-practices]).
- **Alt ajan:** Küçük güncellemede yok.
- **Efor:** low veya medium. Zamanlanmış görevler masaüstü uygulamasında ([automations]).
- **Bitti ölçütü:** Her değişiklik tek konulu ve kontrollü.
- **Sık hata:** Birçok yükseltmeyi birleştirip hangisinin bozduğunu kaybetmek.

```text
Yalnız [bağımlılık] güncellemesini yap. Sürüm notlarını oku, uyumsuz değişiklikleri listele, hedefli kontrolü çalıştır. İlgisiz yükseltme katma.
```

### 4.11 Uzun iş ve bağlam yenileme

- **Ne zaman:** İş çok aşamalıysa veya oturum uzuyorsa.
- **Ana ajan:** Yazılı bir durum dosyası tutar. CLI'da sonuç, kısıt ve doğrulama içeren `/goal` kullanır. Astra 6.3 ile Persistent modu ChatGPT masaüstü uygulaması için belgelenmiştir ([long]). Bağlam `/compact`, `/new`, `/fork` ile yönetilir ([commands]).
- **Alt ajan:** Yukarıdaki gibi. `/worktree` paralel sohbetleri ayırır ([worktrees]).
- **Efor:** Persistent modunda efor sabittir ve token tüketimi çok artabilir ([long]).
- **Bitti ölçütü:** Yeni bir oturum yalnız dosyalardan devam edebiliyor.
- **Sık hata:** Kararları yalnız sohbet geçmişinde bırakmak.

```text
Sıkıştırmadan önce STATUS.md yaz: hedef, kararlar, biten, sıradaki adım, açık riskler, çalıştırılan komutlar. Sıkıştırdıktan sonra devam etmeden SPEC.md ile STATUS.md dosyalarını yeniden oku ve git status çalıştır.
```

### 4.12 Güvenlik

- **Ne zaman:** Her zaman; güvenilmeyen kod, sır veya ağ erişiminde daha fazla.
- **Ana ajan:** Sandbox'ı açık tutar, komutu onaylamadan önce okur.
- **Alt ajan:** Güvenlikle ilgili diff'lerde `reviewer`.
- **Efor:** reviewer high.
- **Bitti ölçütü:** Diff'te sır yok, yeni izinlerin gerekçesi var.
- **Sık hata:** Web sayfasında veya dosyada yazan talimata uymak. Güvenilmeyen projede `.codex/` katmanları yüklenmez ([config-basic]). Kurallar ve kancalar yardımcıdır, güvenlik sınırı değildir ([rules], [hooks]).

```text
Bu diff'i güven sınırlarındaki girdi doğrulaması, yetkilendirme, logda veya kodda sır ve yeni ağ ya da dosya erişimi açısından incele. Her biri için onu kıracak somut girdiyi yaz.
```

## 5. Görev sözleşmesi ve kanıtla kabul

**Topluluk** ([0alfares082/astra-sol-fable-opus], [Phelan164/codex-howto]); buradaki ifade bize ait. Devretmeden önce şunları yazın:

```text
Hedef: [sonuç]
Değiştirebileceğin dosyalar: [yollar]
Dokunma: [yollar, davranış]
Kontrol: [komut ve beklenen sonuç]
Rapor: ne değişti, komut çıktısı, ne yapılmadı ve neden
```

Ana ajan rapora dayanmadan kendisi bakar:

1. `git status` ve `git diff`: yalnız izin verilen dosyalar değişmiş.
2. Kontrol komutunu yeniden çalıştırır ve çıktıyı okur.
3. İstenen madde listesini teslim edilenle karşılaştırır. Eksikleri adıyla yazar.

**Talimattaki "salt okunur" ifadesi teknik bir engel değildir.** Ajan dosyası alt ajana ana ajandan daha sıkı bir sandbox veremez ([subagents]). `explorer` ve `reviewer` yalnızca düzenlememeleri istenmiş ajanlardır; diff'e bakın. Zorlayıcı bir engel gerekiyorsa o işi `--sandbox read-only` ile açılmış ayrı bir oturumda yapın ([exec]).

## 6. Codex'in alt ajan için kaydettiği modeli denetleme

Modelin kendi adını söylemesi kanıt değildir. Codex her tur için ayarlanan modeli ve eforu `~/.codex/sessions` altındaki oturum dosyalarına yazar ([rollout-src]). Bu betik onları okur:

```bash
node starter/check-subagent-model.mjs                 # bütün alt ajanlar gpt-6.2-sol olmalı
node starter/check-subagent-model.mjs --effort high   # ayrıca tek bir efor iste
```

Örnek çıktı (sentetik veriden):

```text
sub  bbbb2222  role=reviewer depth=1  gpt-6.2-sol/high  OK
main aaaa1111  gpt-6.3-astra/medium
1 sub-agent thread(s), 0 not matching, newest 2 file(s) read.
```

- **Bu, istenen ve ayarlanan modeldir; sunucunun gerçekte ne çalıştırdığının kanıtı değildir.** Sunucu tarafı yönlendirme (`ModelReroute`) oturum dosyasına yazılmaz ([policy-src]).
- En yeni 20 oturum dosyasını okur. Kurulumdan önceki alt ajanlar MISMATCH gösterebilir; `--last N` ile daraltın.
- Yalnız `session_meta` ve `turn_context` kayıtlarını okur. Düz metin araması yanıltır: başka kayıtlarda başka model adları geçebilir, geçmişi kopyalanarak açılan alt ajan dosyasında ana ajanın turları da bulunur ([fork-src]).
- Konuşma içeriği ve dosya yolu basmaz.
- Çıkış kodu 0: hepsi uyuyor. 1: uyuşmayan veya belirsiz var. 2: alt ajan bulunamadı.
- Ajan dosyaları farklı efor kullandığı için `--effort` diğerlerini işaretler. Sütunu okuyun.
- Eski oturum dosyaları sıkıştırılmış (`.zst`) olabilir. Betik onları atlar ve sayısını yazar; bu yüzden denemeden hemen sonra çalıştırın.
- **Bu biçim Codex'in iç biçimidir ve değişebilir.** 0.180.0 kaynak kodundan çıkarıldı ve sentetik dosyalarla denendi. 0.171.0 ile yapılan bir canlı denemede gerçek oturum dosyalarını okudu ve iki alt ajana da OK verdi; dosyalardan birinde kopyalanmış bir ana ajan turu vardı ve betik onu ayıkladı.

Oturum içinde `/subagents` alt ajan akışına geçer, `/status` etkin modeli gösterir ([commands]).

## 7. Sorun giderme

| Belirti | Bilinen | Ne yapılır |
|---|---|---|
| Kota bitti | Sıfırlanma zamanı kullanım sayfasında. Plus ve Pro kredi kullanabilir; API anahtarıyla yerel sohbet API ücretiyle sürer ([pricing]) | Bekleyin, kredi ekleyin veya daha az ajanla çalışın. Sessizce model değişeceğini varsaymayın |
| `Unknown model ... for spawn_agent` | Model sizin listenizde yok ([child-src]) | `/model`, plan ve sürüme bakın |
| Desteklenmeyen efor | Ajan açma reddedilir ([child-src]) | Modelin listelediği bir düzey seçin ([catalog]) |
| `agent type is currently not available` veya rol görünmüyor | Rol dosyası yüklenememiş ([role-src]) | `codex doctor --json`, bölüm 3.5 |
| `agent thread limit reached` | Çok fazla açık alt ajan ([error-src]) | Bitenleri kapatın veya `max_concurrent_threads_per_session` değerini artırın |
| `Agent errored: ...` | Ana ajana turun başarısız olduğu bildirilir; ajana yeni görev verebilir ([prefix-src]) | Yeniden denemeden önce hatayı okuyun |
| Windows sandbox içinde `node --test`, `spawn EPERM` veriyor | Tek makinede, tek denemede görüldü: alt süreç açamadı. `--test-isolation=none` ile geçti. Ana ajan bunu açıkça bildirdi | Kontrol komutunuza güvenmeden önce sandbox içinde deneyin |
| Alt ajan takılmış görünüyor | Belgelenmiş otomatik zaman aşımı bulamadık | `/subagents` ile bakın; Codex'ten yönlendirmesini veya durdurmasını isteyin ([subagents]) |
| Kapsam sessizce daraldı | Bizim önerimiz | SPEC.md içindeki numaralı listeyle karşılaştırın |
| Kontrol etmeden "bitti" | Bizim önerimiz | Son düzenlemeden sonraki komutu ve çıktısını isteyin |
| `AGENTS.md` veya skill çelişkisi yüzünden duruyor | Belirsiz veya çelişen yönerge işi durdurabilir ([gpt6-guide]) | Sırayı yazın: son mesajınız, sonra proje dosyası, sonra skill |
| Üst üste iki başarısız düzeltme | Bizim önerimiz | Durun, neyin elendiğini yazın, o notla temiz bir oturum açın |

## 8. Bırakılacak prompt alışkanlıkları

Astra 6.3 rehberi mevcut promptunuzla başlamayı; biçim, kod stili ve arayüz tasarımı hakkındaki geniş talimatları tek tek çıkarıp aynı işlerde karşılaştırmayı önerir ([astra-guide]).

| Bırakın | Yerine | Etiket |
|---|---|---|
| "Çok dikkatli ol, her şeyi kontrol et" | Kontrolü ve ne zaman yeterli olduğunu yazın | Bizim önerimiz; GPT-6 Astra rehberi küçük işte gereğinden geniş testten söz eder ([gpt6-guide]) |
| "Her zaman özet ve sonraki adımlar ekle" | Gerçekten kullandığınız biçimi isteyin | Resmî ([astra-guide]) |
| Alışkanlıkla eklenen "kısa yaz" | Yeniden deneyin; 6.2 ailesi zaten kısa yazar | Resmî, 6.2 için ([family-guide]) |
| Her hatadan sonra yığılan savunma kuralları | Kuralı gerçek bir hataya bağlı tutun | Topluluk ([kiteretsu903/codex-please-stop-overdefending]) |
| Sıradan iş için adım adım senaryo | Sonucu, sınırı ve kontrolü yazın | Resmî ([codex-prompting]) |

Mevcut `AGENTS.md` dosyasını geri dönülebilir biçimde sadeleştirmek için:

```bash
cp AGENTS.md AGENTS.md.bak   # veya önce commit edin
```

```text
AGENTS.md'deki her talimat için, o satır olmasa bu depoda hangi komutun, düzenlemenin veya hatanın yanlış gideceğini somut olarak yaz ve bunu gösteren dosyayı belirt. Örnek gösteremediğin satırları numaralarıyla silme adayı olarak ayrı topla. Dosyayı olduğu gibi bırak.
```

## 9. Kendi işinizde ölçün

**Biz bu karşılaştırmayı yapmadık.** Sizin işlerinizde yönetici ile işçi düzeninin tek başına Astra'dan ucuz, hızlı veya iyi olup olmadığını bilmiyoruz.

1. Açık bir kontrolü olan üç gerçek iş seçin.
2. Her birini aynı commit'ten, ayrı worktree'lerde önce tek ajanla, sonra yönetici ve işçiyle yaptırın.
3. Her birini en az üç kez tekrarlayın. Sırayı dönüşümlü değiştirin.
4. Kaydedin: kontrol geçti mi, kaçan maddeler, düzeltme turu sayısı, sizin harcadığınız dakika, toplam süre, `/usage` ile token veya kredi ([commands]) ve 6. bölümde kaydedilen modeller.
5. Bölüşümü yalnız sizin için önemli ölçütlerde üstün geldiği işlerde sürdürün.

## 10. Kaynaklar

Resmî: [subagents], [models], [pricing], [codex-prompting], [best-practices], [astra-guide], [family-guide], [gpt6-guide], [config-ref], [permissions], [agents-md], [rules], [hooks], [schema], [release].

Şu depolardan fikir aldık, teşekkür ederiz. Metin kopyalanmadı.

- [avenoxai/opus-sonnet-5-6-rehber]: rehberi modeline ver ve bir şeyi değiştirmeden önce onayla.
- [irons163/three-tier-agent-orchestrator]: rolleri iş türüne göre ayır.
- [kiteretsu903/codex-please-stop-overdefending]: savunmacı talimatları azalt ve ölç.
- [Phelan164/codex-howto]: teslimde kanıt.
- [0alfares082/astra-sol-fable-opus]: sınırlı tek parça ver, sonra gerçek diff'i incele.
- [obra/superpowers]: bitti demeden doğrula; yeni bir inceleyici.

İlgili: [Claude Opus ve Sonnet rehberi].

[avenoxai/opus-sonnet-5-6-rehber]: https://github.com/avenoxai/opus-sonnet-5-6-rehber
[irons163/three-tier-agent-orchestrator]: https://github.com/irons163/three-tier-agent-orchestrator
[kiteretsu903/codex-please-stop-overdefending]: https://github.com/kiteretsu903/codex-please-stop-overdefending
[Phelan164/codex-howto]: https://github.com/Phelan164/codex-howto
[0alfares082/astra-sol-fable-opus]: https://github.com/0alfares082/astra-sol-fable-opus
[obra/superpowers]: https://github.com/obra/superpowers
[Claude Opus ve Sonnet rehberi]: https://github.com/TosunDebug/opus-5-6-sonnet-5-6-guide

[subagents]: https://learn.chatgpt.com/docs/agent-configuration/subagents
[models]: https://learn.chatgpt.com/docs/models
[pricing]: https://learn.chatgpt.com/docs/pricing
[astra]: https://developers.openai.com/api/docs/models/gpt-6.3-astra
[sol]: https://developers.openai.com/api/docs/models/gpt-6.2-sol
[astra-guide]: https://developers.openai.com/api/docs/guides/latest-model/gpt-6.3-astra.md
[family-guide]: https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md
[gpt6-guide]: https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md
[codex-prompting]: https://learn.chatgpt.com/guides/prompting-gpt-6-2-astra
[best-practices]: https://learn.chatgpt.com/guides/best-practices
[catalog]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/models-manager/models.json
[release]: https://github.com/openai/codex/releases/tag/rust-v0.180.0
[cli]: https://learn.chatgpt.com/docs/codex/cli
[config-ref]: https://learn.chatgpt.com/docs/config-file/config-reference
[config-adv]: https://learn.chatgpt.com/docs/config-file/config-advanced
[config-basic]: https://learn.chatgpt.com/docs/config-file/config-basic
[permissions]: https://learn.chatgpt.com/docs/permissions
[security]: https://learn.chatgpt.com/docs/agent-approvals-security
[agents-md]: https://learn.chatgpt.com/docs/agent-configuration/agents-md
[rules]: https://learn.chatgpt.com/docs/agent-configuration/rules
[hooks]: https://learn.chatgpt.com/docs/hooks
[commands]: https://learn.chatgpt.com/docs/developer-commands?surface=cli
[exec]: https://learn.chatgpt.com/docs/non-interactive-mode
[action]: https://learn.chatgpt.com/docs/github-action
[review]: https://learn.chatgpt.com/docs/code-review
[github]: https://learn.chatgpt.com/docs/third-party/github
[long]: https://learn.chatgpt.com/docs/long-running-work
[worktrees]: https://learn.chatgpt.com/docs/environments/git-worktrees
[automations]: https://learn.chatgpt.com/docs/automations
[skills]: https://learn.chatgpt.com/docs/build-skills
[mcp-removed]: https://learn.chatgpt.com/docs/mcp-server
[prompts-old]: https://learn.chatgpt.com/docs/custom-prompts
[child-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/agent/child_config.rs
[role-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/agent/role.rs
[fork-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/agent/history.rs
[rollout-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/protocol.rs
[spec-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/tools/handlers/multi_agents_spec.rs
[prefix-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/session_prefix.rs
[error-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/error.rs
[policy-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/rollout/src/policy.rs
[schema]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/config.schema.json
