# session-notes

Claude Code için oturum bazlı notlar. Kendine bir not bırak, döndüğünde nerede kaldığını gör.

İngilizce (varsayılan) ve Türkçe. [English README](README.md)

![Not panelinin temsili görseli](assets/notes-pane.svg)

*Örnek notlarla not panelinin temsili görseli (İngilizce arayüz); uygulamadaki görünüm biraz farklı olabilir.*

## Özellikler

- `/note <başlık>` geçerli oturuma not ekler. Alt satırlar not metni olur.
- `/notes` not panelini açar: not ekleyip silebilir, diğer oturumları açıp notlarını okuyabilir veya silebilirsiniz.
- Panelde başlıkta Enter not metnine geçer; not oradaki **Kaydet** ile saklanır.
- Son silinen not **Geri al** ile geri getirilebilir.
- Uzun notlar katlanır, uzun listeler sayfalanır.
- Notu olan oturumda yazı kutusunun üstünde soluk **Tümünü göster (N)** düğmesi çıkar. Not metni orada hiç gösterilmez.
- Her notta oluşturulma zamanı görünür.
- `/notes lang tr` veya `/notes lang en` dili değiştirir; `/notes lang` geçerli dili gösterir.

## Kurulum

Terminaldeki bir Claude Code oturumunda:

```
/plugin install session-notes --marketplace muminkoykiran/session-notes
```

Marketplace eklemek için `y` yazın, ardından kapsamı seçin.

Kabuktan:

```
claude plugin install session-notes --marketplace muminkoykiran/session-notes
```

`/plugin` komutunun çalışmadığı masaüstü uygulamasında: yazı kutusunun yanındaki **+** → **Plugins** → marketplace olarak `muminkoykiran/session-notes` ekle → **Add plugin**.

Mod (function hooks) desteği olan bir Claude Code sürümü gerekir. 2.1.354 ile geliştirildi ve denendi.

## Veri ve gizlilik

- Notlar ve dil seçimi eklentinin kendi deposunda, Claude Code yapılandırma klasöründeki bir JSON dosyasında tutulur. Eklenti ağ isteği yapmaz.
- Depo oturumlarınız arasında ortaktır; panel diğer oturumların notlarını bu sayede listeler.
- `/note` ile eklenen not konuşmaya yazılmış olur; yazdığınız diğer komutlar gibi düşünün: modele gönderilebilir. Notlara gizli bilgi koymayın.
- Dil tüm oturumlar için geçerlidir. Açık oturumlardaki komut açıklamaları o oturum yeniden başladığında güncellenir.

## Sınırlar

- 120 karakterden uzun başlık kısaltılır; tam metni not gövdesinde korunur.
- Not metni 10.000 karakterle sınırlıdır.
- Claude Code bir eklentinin deposunu toplam 4 MiB ile sınırlar. Kayıt başarısız olursa eski notları silin: panelde **Diğer oturumlar** altından bir oturumu açıp notlarını kaldırabilirsiniz.
- Bu sürümün okuyamadığı bir kayıt, üzerine yazılmadan önce `backup:` anahtarına kopyalanır. Panel bu durumda yedekleri silme düğmesi gösterir.

## Geliştirme

```
claude plugin validate .
claude plugin test .
```

Ayrıntılar: [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), [SECURITY.md](SECURITY.md).

## Lisans

[MIT](LICENSE)
