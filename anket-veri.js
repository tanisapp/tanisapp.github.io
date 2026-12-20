/* tanış ilk buluşma anketi: Google Forms'taki soruların birebir kopyası (19.12.2026'da formdan çıkarıldı).
   Seçenek metinleri formdakiyle harfi harfine aynı olmalı; yoksa cevap forma "diğer" gibi düşer.
   etiketler: ekranda görünen metin (forma yine seçenek metni gider); secenekler sırası yalnız ekran sırasıdır.
   sahne: sorunun üstündeki küçük saat etiketi; sitedeki geri sarılan akşamın sahnesine bağlar, ölçüme karışmaz.
   soru metni forma gitmez (Google yalnız entry ve seçenek metnini alır); anlamı formdakiyle aynı kalmalı.
   bolum: formdaki bölüm sırası (pageHistory için). kosul: soru yalnız bu cevap verildiyse sorulur.
   Bu dosya veri; mantık anket.js'te. */
window.ANKET = Object.freeze({
  adres: 'https://docs.google.com/forms/d/e/1FAIpQLSdZQ_UtPKjdAIfDOfonUk4HaJ9SG9FEm6REjTAUsVyb9QOo_Q/formResponse',
  /* Açılış haberi: AYRI bir Google Forms formu (20.12.2026'da formdan çıkarıldı). Anket cevaplarıyla aynı istekte
     ya da aynı kayıtta gitmez; teşekkür ekranında, anket gönderildikten sonra ve yalnız istenirse ayrıca gönderilir.
     Onay kutusunun değeri formdaki seçenekle harfi harfine aynı olmalı. */
  haber: Object.freeze({
    adres: 'https://docs.google.com/forms/d/e/1FAIpQLSc20ZKn55QTTRtaWVNHc0Sv_ghqg4n5Xw8KPI1XcrJxw2kxqA/formResponse',
    eposta: '1667458359',
    riza: '1289363422',
    rizaMetni: "E-postamın yalnız Tanış'ın açılış haberi için kullanılmasına ve yurt dışındaki Google sunucularına aktarılmasına açık rıza veriyorum.",
  }),
  sorular: Object.freeze([
    {
      "id": "yas",
      "bolum": 0,
      "entry": "616352115",
      "tip": "tek",
      "sahne": "Başlamadan",
      "soru": "Kaç yaşındasın?",
      "ipucu": "Anket 18 yaş ve üstü için.",
      "zorunlu": true,
      "secenekler": [
        "18'den küçüğüm",
        "18–24",
        "25–29",
        "30–34",
        "35 ve üstü"
      ],
      "bitiren": "18'den küçüğüm"
    },
    {
      "id": "cinsiyet",
      "bolum": 1,
      "entry": "2001664050",
      "tip": "tek",
      "sahne": "Başlamadan",
      "soru": "Cinsiyetin ne?",
      "ipucu": "Cevapları karşılaştırabilmek için soruyoruz.",
      "zorunlu": true,
      "secenekler": [
        "Kadın",
        "Erkek",
        "Başka",
        "Belirtmek istemiyorum"
      ],
      "etiketler": {
        "Başka": "Diğer",
        "Belirtmek istemiyorum": "Söylemek istemiyorum"
      }
    },
    {
      "id": "plan",
      "bolum": 1,
      "entry": "353738203",
      "tip": "tek",
      "sahne": "Eşleştikten sonra",
      "soru": "Eşleştin, yazışıyorsunuz. Buluşma planını genelde nasıl yapıyorsunuz?",
      "ipucu": "Hiç kullanmadıysan son seçeneği seç.",
      "zorunlu": true,
      "secenekler": [
        "Ben öneririm",
        "O önerir",
        "Uzun yazışıp birlikte karar veririz",
        "Çoğu zaman buluşmaya dönmüyor",
        "Tanışma uygulaması kullanmadım"
      ],
      "etiketler": {
        "O önerir": "Karşımdaki önerir"
      }
    },
    {
      "id": "sehir",
      "bolum": 1,
      "entry": "549259738",
      "tip": "tek",
      "sahne": "18:30 · Yer",
      "soru": "Hangi şehirde yaşıyorsun?",
      "zorunlu": true,
      "secenekler": [
        "İstanbul",
        "Ankara",
        "İzmir",
        "Bursa",
        "Antalya",
        "Eskişehir",
        "Başka bir şehir",
        "Yurt dışı"
      ]
    },
    {
      "id": "semt",
      "bolum": 2,
      "entry": "659823643",
      "tip": "tek",
      "sahne": "18:30 · Yer",
      "soru": "İstanbul'da en çok hangi semtte vakit geçiriyorsun?",
      "ipucu": "Evinin olduğu yer değil, en çok bulunduğun yer.",
      "zorunlu": true,
      "secenekler": [
        "Kadıköy",
        "Beşiktaş",
        "Şişli",
        "Sarıyer",
        "Üsküdar",
        "İstanbul'da başka bir semt"
      ],
      "etiketler": {
        "İstanbul'da başka bir semt": "Başka bir semt"
      },
      "kosul": {
        "sehir": "İstanbul"
      }
    },
    {
      "id": "mekan-kadikoy",
      "bolum": 3,
      "entry": "574070371",
      "tip": "cok",
      "sahne": "18:30 · Masa",
      "soru": "Kadıköy'de ilk buluşma için hangilerine giderdin?",
      "ipucu": "En fazla üç. Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
      "zorunlu": false,
      "secenekler": [
        "Asuman Moda",
        "Cherrybean Coffees Moda",
        "Küçük Moda Çay Bahçesi",
        "Moda Aile Çay Bahçesi",
        "Coffee Manifesto (Yeldeğirmeni)",
        "Story Coffee & Food (Yeldeğirmeni)"
      ],
      "enCok": 3,
      "kosul": {
        "semt": "Kadıköy"
      }
    },
    {
      "id": "mekan-besiktas",
      "bolum": 4,
      "entry": "656830343",
      "tip": "cok",
      "sahne": "18:30 · Masa",
      "soru": "Beşiktaş'ta ilk buluşma için hangilerine giderdin?",
      "ipucu": "En fazla üç. Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
      "zorunlu": false,
      "secenekler": [
        "Minoa Akaretler",
        "Supper Bakery Akaretler",
        "Şairler Kahvesi (Akaretler)",
        "Doorstep Coffee Shop (Arnavutköy)",
        "Boğaziçi Bebek Cafe",
        "Meşhur Bebek Badem Ezmecisi",
        "Petra Roasting Co Bebek",
        "Harvard Cafe & Bistro (Etiler)",
        "Kahve Dünyası Akmerkez AVM (Etiler)",
        "Ihlamur Kasrı Kahvaltı Köşkü / Kafeterya",
        "Fred Coffee, Zorlu Center (Levazım)",
        "Vakkorama Cafe, Zorlu Center (Levazım)",
        "Kahve Dünyası Kanyon AVM (Levent)",
        "Mado Ortaköy",
        "The House Café Ortaköy",
        "Beşiktaş İskele Kütüphanesi, Kitap Kafe (Sinanpaşa)",
        "Yıldız Parkı Kır Kahvesi Sosyal Tesisi",
        "Kahve Dünyası Beşiktaş (Çarşı)"
      ],
      "enCok": 3,
      "kosul": {
        "semt": "Beşiktaş"
      }
    },
    {
      "id": "mekan-sisli",
      "bolum": 5,
      "entry": "4302865",
      "tip": "cok",
      "sahne": "18:30 · Masa",
      "soru": "Şişli'de ilk buluşma için hangilerine giderdin?",
      "ipucu": "En fazla üç. Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
      "zorunlu": false,
      "secenekler": [
        "Casa Cooklife (Bomonti)",
        "Griffin Bomonti",
        "Kozmos Bomonti",
        "Montag Coffee Roasters Bomonti",
        "Lluvia Cafe, Maçka Parkı",
        "Kahve Dünyası Mecidiyeköy",
        "Bröd Nişantaşı (Teşvikiye)",
        "Coffee Department (Teşvikiye)",
        "Federal Coffee Company Teşvikiye",
        "Grandma Bakery Cafe (Teşvikiye)",
        "MOC Coffee Nişantaşı (Teşvikiye)",
        "Pioni Coffee (Teşvikiye)",
        "Rawsters Topağacı (Teşvikiye)",
        "Vi Coffee & Healthy Living (Teşvikiye)"
      ],
      "enCok": 3,
      "kosul": {
        "semt": "Şişli"
      }
    },
    {
      "id": "mekan-sariyer",
      "bolum": 6,
      "entry": "250336046",
      "tip": "cok",
      "sahne": "18:30 · Masa",
      "soru": "Sarıyer'de ilk buluşma için hangilerine giderdin?",
      "ipucu": "En fazla üç. Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
      "zorunlu": false,
      "secenekler": [
        "Kahve Dünyası, Vadi İstanbul AVM (Ayazağa/Maslak)",
        "Emirgan Sütiş",
        "Sakıp Sabancı Müzesi - Müzedechanga Kış Bahçesi Kafe (Emirgan)",
        "Karafırın Maslak",
        "Starbucks Sun Plaza (Maslak)",
        "Cafe Nar (Rumelihisarı)",
        "Rumeli Kale Cafe & Restaurant (Rumelihisarı)"
      ],
      "enCok": 3,
      "kosul": {
        "semt": "Sarıyer"
      }
    },
    {
      "id": "mekan-uskudar",
      "bolum": 7,
      "entry": "1841804661",
      "tip": "cok",
      "sahne": "18:30 · Masa",
      "soru": "Üsküdar'da ilk buluşma için hangilerine giderdin?",
      "ipucu": "En fazla üç. Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
      "zorunlu": false,
      "secenekler": [
        "Nevmekân Kuzguncuk",
        "Çınaraltı Cafe (Kuzguncuk)",
        "Katibim Cafe & Restaurant (Salacak)",
        "Nevmekân Sahil (Şemsipaşa)"
      ],
      "enCok": 3,
      "kosul": {
        "semt": "Üsküdar"
      }
    },
    {
      "id": "etkinlik",
      "bolum": 8,
      "entry": "339901812",
      "tip": "cok",
      "sahne": "19:30 · Buluşma",
      "soru": "İlk buluşmada en çok ne yapmak istersin?",
      "ipucu": "En fazla iki.",
      "zorunlu": true,
      "secenekler": [
        "Kahve ya da tatlı",
        "Kahvaltı ya da brunch",
        "Akşam yemeği",
        "İçki ya da bar",
        "Yürüyüş (sahil, park)",
        "Müze, sergi ya da kitapçı",
        "Başka"
      ],
      "etiketler": {
        "Başka": "Diğer",
        "İçki ya da bar": "Bir şeyler içmek (bar)"
      },
      "enCok": 2
    },
    {
      "id": "uygulamalar",
      "bolum": 8,
      "entry": "1040182139",
      "tip": "cok",
      "sahne": "Daha önce, telefonda",
      "soru": "Şu an hangi tanışma uygulamalarını kullanıyorsun?",
      "ipucu": "Birden fazla seçebilirsin.",
      "zorunlu": true,
      "secenekler": [
        "Hiçbirini kullanmıyorum",
        "Tinder",
        "Bumble",
        "Hinge",
        "happn",
        "Badoo",
        "Başka bir uygulama"
      ],
      "tekBasina": "Hiçbirini kullanmıyorum"
    },
    {
      "id": "yorgunluk",
      "bolum": 8,
      "entry": "854348469",
      "tip": "cok",
      "sahne": "Daha önce, telefonda",
      "soru": "Tanışma uygulamalarında seni en çok ne yoruyor?",
      "ipucu": "En fazla iki. Hiç kullanmadıysan boş geçebilirsin.",
      "zorunlu": false,
      "secenekler": [
        "Sahte ya da şüpheli profiller",
        "Yazışma uzuyor, buluşmaya dönmüyor",
        "Güvenlik endişesi",
        "Herkes birbirine benziyor",
        "Önemli özellikler ücretli",
        "Hiçbiri, memnunum"
      ],
      "enCok": 2,
      "tekBasina": "Hiçbiri, memnunum"
    },
    {
      "id": "oneri",
      "bolum": 8,
      "entry": "1285321641",
      "tip": "tek",
      "sahne": "Salı 22:04 · Plan",
      "soru": "Eşleşince uygulama buluşma için gün, saat ve yer önerse ne kadar isterdin?",
      "zorunlu": true,
      "secenekler": [
        "Hiç istemem",
        "Pek istemem",
        "Fark etmez",
        "Biraz isterim",
        "Çok isterim"
      ]
    },
    {
      "id": "dener",
      "bolum": 8,
      "entry": "1797504258",
      "tip": "tek",
      "sahne": "23:40",
      "soru": "Son soru: tanış açılınca dener misin?",
      "zorunlu": true,
      "secenekler": [
        "Kesin denerim",
        "Belki",
        "Sanmıyorum"
      ]
    }
  ]),
});
