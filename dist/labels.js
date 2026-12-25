const locales = {
  en: 'English',
  ar: 'العربية',
  bn: 'বাংলা',
  id: 'Bahasa Indonesia',
  ur: 'اردو',
  fr: 'Français',
  tr: 'Türkçe',
}
const translations = {
  ar: 'العربية',
  en: 'English',
  bn: 'বাংলা',
  id: 'Bahasa Indonesia',
  ur: 'اردو',
  fr: 'Français',
  tr: 'Türkçe',
  es: 'Español',
  ru: 'Русский',
  sv: 'Svenska',
  zh: '中文',
  transliteration: 'Transliteration',
}
const labels = {
  en: 'Today|Qur’an|Qibla|Tasbih|More|Next prayer|Prayer times|Fajr|Sunrise|Dhuhr|Asr|Maghrib|Isha|Verse of the day|Quick access|Duas|Calendar|Fasting|Tracker|Mosques|Zakat|Prayer guide|Settings|Location|Search for a city|Use my location|Language|Save|Reminders|Tomorrow|Read surah|Search|Bookmarks|Reset|Done|In|Hours|Minutes|Seconds|Prayer tracker|Calculation method|Time format|Change location|Night prayer|Close',
  ar: 'اليوم|القرآن|القبلة|التسبيح|المزيد|الصلاة القادمة|مواقيت الصلاة|الفجر|الشروق|الظهر|العصر|المغرب|العشاء|آية اليوم|وصول سريع|الأدعية|التقويم|الصيام|المتابعة|المساجد|الزكاة|دليل الصلاة|الإعدادات|الموقع|ابحث عن مدينة|استخدم موقعي|اللغة|حفظ|التذكيرات|غداً|اقرأ السورة|بحث|المحفوظات|إعادة ضبط|تم|بعد|ساعة|دقيقة|ثانية|متابعة الصلاة|طريقة الحساب|تنسيق الوقت|تغيير الموقع|قيام الليل|إغلاق',
  bn: 'আজ|কুরআন|কিবলা|তাসবিহ|আরও|পরবর্তী নামাজ|নামাজের সময়|ফজর|সূর্যোদয়|যোহর|আসর|মাগরিব|এশা|আজকের আয়াত|দ্রুত দেখুন|দোয়া|ক্যালেন্ডার|রোজা|হিসাব|মসজিদ|যাকাত|নামাজ শিক্ষা|সেটিংস|অবস্থান|শহর খুঁজুন|আমার অবস্থান|ভাষা|সংরক্ষণ|অনুস্মারক|আগামীকাল|সূরা পড়ুন|অনুসন্ধান|বুকমার্ক|রিসেট|সম্পন্ন|বাকি|ঘণ্টা|মিনিট|সেকেন্ড|নামাজের হিসাব|গণনা পদ্ধতি|সময়ের ধরন|অবস্থান পরিবর্তন|তাহাজ্জুদ|বন্ধ করুন',
  id: 'Hari ini|Al-Qur’an|Kiblat|Tasbih|Lainnya|Salat berikutnya|Waktu salat|Subuh|Terbit|Zuhur|Asar|Magrib|Isya|Ayat hari ini|Akses cepat|Doa|Kalender|Puasa|Catatan|Masjid|Zakat|Panduan salat|Pengaturan|Lokasi|Cari kota|Gunakan lokasi saya|Bahasa|Simpan|Pengingat|Besok|Baca surah|Cari|Penanda|Atur ulang|Selesai|Dalam|Jam|Menit|Detik|Catatan salat|Metode perhitungan|Format waktu|Ubah lokasi|Salat malam|Tutup',
  ur: 'آج|قرآن|قبلہ|تسبیح|مزید|اگلی نماز|نماز کے اوقات|فجر|طلوع آفتاب|ظہر|عصر|مغرب|عشاء|آج کی آیت|فوری رسائی|دعائیں|کیلنڈر|روزہ|ریکارڈ|مساجد|زکوٰۃ|نماز کا طریقہ|ترتیبات|مقام|شہر تلاش کریں|میرا مقام استعمال کریں|زبان|محفوظ کریں|یاد دہانی|کل|سورہ پڑھیں|تلاش|بک مارکس|دوبارہ شروع|مکمل|باقی|گھنٹے|منٹ|سیکنڈ|نماز کا ریکارڈ|حساب کا طریقہ|وقت کی شکل|مقام بدلیں|تہجد|بند کریں',
  fr: 'Accueil|Coran|Qibla|Tasbih|Plus|Prochaine prière|Horaires de prière|Fajr|Lever|Dhuhr|Asr|Maghrib|Isha|Verset du jour|Accès rapide|Invocations|Calendrier|Jeûne|Suivi|Mosquées|Zakat|Guide|Réglages|Lieu|Chercher une ville|Ma position|Langue|Enregistrer|Rappels|Demain|Lire la sourate|Rechercher|Favoris|Réinitialiser|Terminé|Dans|Heures|Minutes|Secondes|Suivi des prières|Méthode de calcul|Format horaire|Changer de lieu|Prière de nuit|Fermer',
  tr: 'Bugün|Kur’an|Kıble|Tesbih|Diğer|Sonraki namaz|Namaz vakitleri|İmsak|Güneş|Öğle|İkindi|Akşam|Yatsı|Günün ayeti|Hızlı erişim|Dualar|Takvim|Oruç|Takip|Camiler|Zekât|Namaz rehberi|Ayarlar|Konum|Şehir ara|Konumumu kullan|Dil|Kaydet|Hatırlatıcılar|Yarın|Sureyi oku|Ara|Yer imleri|Sıfırla|Bitti|Kalan|Saat|Dakika|Saniye|Namaz takibi|Hesaplama yöntemi|Saat biçimi|Konumu değiştir|Gece namazı|Kapat',
}
const keys =
  'today quran qibla tasbih more next times fajr sunrise dhuhr asr maghrib isha verse quick duas calendar fasting tracker mosques zakat guide settings location searchCity gps language save reminders tomorrow read search bookmarks reset done in hours minutes seconds log method format change tahajjud close'.split(
    ' ',
  )
function dictionary(lang) {
  return Object.fromEntries(labels[lang].split('|').map((s, i) => [keys[i], s]))
}
