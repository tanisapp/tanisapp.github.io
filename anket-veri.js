/* tanış ilk buluşma anketi: Google Forms'taki soruların birebir kopyası (19.12.2026'da formdan çıkarıldı).
   Seçenek metinleri formdakiyle harfi harfine aynı olmalı; yoksa cevap forma "diğer" gibi düşer.
   bolum: formdaki bölüm sırası (pageHistory için). kosul: soru yalnız bu cevap verildiyse sorulur.
   Bu dosya veri; mantık anket.js'te. */
window.ANKET = Object.freeze({
  adres: 'https://docs.google.com/forms/d/e/1FAIpQLSdZQ_UtPKjdAIfDOfonUk4HaJ9SG9FEm6REjTAUsVyb9QOo_Q/formResponse',
  // Formun teşekkür sayfasındaki isteğe bağlı "açılınca haber al" formu
  haberFormu: 'https://docs.google.com/forms/d/e/1FAIpQLSc20ZKn55QTTRtaWVNHc0Sv_ghqg4n5Xw8KPI1XcrJxw2kxqA/viewform',
  sorular: Object.freeze([
    {
      "id": "yas",
      "bolum": 0,
      "entry": "616352115",
      "tip": "tek",
      "soru": "Yaş aralığın",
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
      "soru": "Cinsiyetin",
      "zorunlu": true,
      "secenekler": [
        "Kadın",
        "Erkek",
        "Belirtmek istemiyorum",
        "Başka"
      ]
    },
    {
      "id": "plan",
      "bolum": 1,
      "entry": "353738203",
      "tip": "tek",
      "soru": "Eşleştiğin biriyle buluşma planını genelde nasıl yapıyorsunuz?",
      "zorunlu": true,
      "secenekler": [
        "Ben öneririm",
        "O önerir",
        "Uzun yazışıp birlikte karar veririz",
        "Çoğu zaman buluşmaya dönmüyor",
        "Tanışma uygulaması kullanmadım"
      ]
    },
    {
      "id": "sehir",
      "bolum": 1,
      "entry": "549259738",
      "tip": "tek",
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
      "soru": "İstanbul'da en çok hangi semtte vakit geçiriyorsun?",
      "zorunlu": true,
      "secenekler": [
        "Kadıköy",
        "Beşiktaş",
        "Şişli",
        "Sarıyer",
        "Üsküdar",
        "İstanbul'da başka bir semt"
      ],
      "kosul": {
        "sehir": "İstanbul"
      }
    },
    {
      "id": "mekan-kadikoy",
      "bolum": 3,
      "entry": "574070371",
      "tip": "cok",
      "soru": "Bu semtte ilk buluşma için hangilerine giderdin? (en fazla 3)",
      "zorunlu": false,
      "secenekler": [
        "Asuman Moda",
        "Cherrybean Coffees Moda",
        "Küçük Moda Çay Bahçesi",
        "Moda Aile Çay Bahçesi",
        "Coffee Manifesto (Yeldeğirmeni)",
        "Story Coffee & Food (Yeldeğirmeni)"
      ],
      "ipucu": "Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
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
      "soru": "Bu semtte ilk buluşma için hangilerine giderdin? (en fazla 3)",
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
      "ipucu": "Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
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
      "soru": "Bu semtte ilk buluşma için hangilerine giderdin? (en fazla 3)",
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
      "ipucu": "Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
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
      "soru": "Bu semtte ilk buluşma için hangilerine giderdin? (en fazla 3)",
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
      "ipucu": "Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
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
      "soru": "Bu semtte ilk buluşma için hangilerine giderdin? (en fazla 3)",
      "zorunlu": false,
      "secenekler": [
        "Nevmekân Kuzguncuk",
        "Çınaraltı Cafe (Kuzguncuk)",
        "Katibim Cafe & Restaurant (Salacak)",
        "Nevmekân Sahil (Şemsipaşa)"
      ],
      "ipucu": "Bilmediğin ya da gitmeyeceğin yerleri boş bırak.",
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
      "soru": "İlk buluşma için en çok ne yapmayı seçersin? (en fazla 2)",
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
      "enCok": 2
    },
    {
      "id": "uygulamalar",
      "bolum": 8,
      "entry": "1040182139",
      "tip": "cok",
      "soru": "Şu an hangi tanışma uygulamalarını kullanıyorsun?",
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
      "soru": "Tanışma uygulamalarında seni en çok ne yoruyor? (en fazla 2)",
      "zorunlu": false,
      "secenekler": [
        "Sahte ya da şüpheli profiller",
        "Yazışma uzuyor, buluşmaya dönmüyor",
        "Güvenlik endişesi",
        "Herkes birbirine benziyor",
        "Önemli özellikler ücretli",
        "Hiçbiri, memnunum"
      ],
      "ipucu": "Hiç kullanmadıysan boş bırakabilirsin.",
      "enCok": 2,
      "tekBasina": "Hiçbiri, memnunum"
    },
    {
      "id": "oneri",
      "bolum": 8,
      "entry": "1285321641",
      "tip": "tek",
      "soru": "Eşleştikten sonra buluşmanın gününü, saatini ve yerini uygulamanın önermesini ne kadar isterdin?",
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
      "soru": "Tanış açılınca dener misin?",
      "zorunlu": true,
      "secenekler": [
        "Kesin denerim",
        "Belki",
        "Sanmıyorum"
      ]
    }
  ]),
});
