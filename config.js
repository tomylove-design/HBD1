/* =====================================================================
   PINK ROMANTIC SURPRISE — config.js
   ---------------------------------------------------------------------
   ไฟล์นี้รวม "ข้อความส่วนตัว" ทั้งหมดของเว็บไซต์ไว้ที่เดียว
   แก้ไขเฉพาะข้อความในเครื่องหมายคำพูด " " ได้เลย ไม่ต้องแตะไฟล์อื่น

   ✏️  ขึ้นบรรทัดใหม่ = เพิ่มรายการใหม่ใน [ ... ] (คั่นด้วยเครื่องหมาย ,)
   🖼  เปลี่ยนรูป   = วางไฟล์ทับ assets/images/memory.jpg (หรือแก้ memory.image)
   🎵  เปลี่ยนเพลง  = วางไฟล์ทับ assets/music/song.mp3 (หรือแก้ music.src)
   ===================================================================== */

window.SURPRISE_CONFIG = {

  /* ---------- เพลงพื้นหลัง ---------- */
  music: {
    src: "assets/music/Proud - fellow fellow.mp3", // path ของไฟล์เพลง
    volume: 0.6,                  // ความดัง 0.0 – 1.0
    startAt: 0                    // เริ่มเล่นที่วินาทีที่เท่าไร (เช่น 30 = ข้าม intro)
  },

  /* ---------- การเปลี่ยนหน้า ---------- */
  transition: {
    duration: 3000, // เวลารอระหว่างเปลี่ยนหน้า (มิลลิวินาที) — 3000 = 3 วินาที
    messages: {     // ข้อความบน Overlay ระหว่างเดินทางไปแต่ละหน้า
      letter:  "มีจดหมายฉบับเล็ก ๆ รอพี่อยู่…",
      memory:  "มีอีกอย่างที่ผมชอบนะ",
      reasons: "เหตุผลที่พี่พิเศษสำหรับผม…",
      cake:    "ได้เวลาอธิษฐานแล้วนะ…",
      final:   "เกือบถึงแล้ว อีกนิดเดียว…",
      welcome: "เริ่มต้นการเดินทางอีกครั้ง…"
    }
  },

  /* ---------- PAGE 1: Welcome ---------- */
  welcome: {
    eyebrow: "For My Special One",
    title: "Welcome My Love",
    subtitle: "วันเกิดปีนี้ผมมีบางอย่างพิเศษมาให้พี่",
    button: "Start Our Journey",
    hint: "🎧 เปิดเสียงไว้ด้วยนะ จะได้ฟินเต็มที่"
  },

  /* ---------- PAGE 2: Letter ---------- */
  letter: {
    title: "A Little Letter For You",
    hint: "แตะที่ซองจดหมายเพื่อเปิดอ่านนะ 💌",
    paperLabel: "To: My Love",
    openButton: "Open My Letter",
    nextButton: "Next Surprise",
    greeting: "ถึงคนพิเศษของผม",
    lines: [
      "วันเกิดปีนี้ขอให้พี่มีความสุขมากๆ",
      "ไม่ต้องเหงาคนเดียวแล้วน้าา",
      "ดีใจที่ได้เจอพี่นะคับบ"
    ],
    signature: "รักเสมอ, ผมเอง 💗"
  },

  /* ---------- PAGE 3: Our Memory (ใช้รูปเดียวเท่านั้น) ---------- */
  memory: {
    title: "Our Memory",
    image: "assets/images/14.jpg",
    alt: "",
    caption: "Youre cute my love",
    date: "14 · 12 · 2026",
    description: "รูปนี้พี่น่ารักมากๆผมชอบที่สุด💗",
    hint: "แตะที่รูปเพื่อดูภาพใหญ่",
    nextButton: "Next Surprise"
  },

  /* ---------- PAGE 4: Why You're Special ---------- */
  reasons: {
    title: "Why You're Special",
    subtitle: "แตะการ์ดแต่ละใบเพื่อเปิดดูนะ",
    nextButton: "Next Surprise",
    // icon ใช้ได้ 2 แบบ: "heart" หรือ "flower"
    cards: [
      { icon: "heart",  title: "Your Smile",    text: "รอยยิ้มของพี่ทำให้วันธรรมดากลายเป็นวันพิเศษ" },
      { icon: "flower", title: "Your Kindness", text: "พี่เป็นคนที่มีความน่ารักและใส่ใจ" },
      { icon: "heart",  title: "Your Laugh",    text: "เสียงหัวเราะของพี่เป็นสิ่งที่ผมชอบ" },
      { icon: "flower", title: "Your Heart",    text: "ขอบคุณที่เป็นพี่ในแบบที่พี่เป็น" },
      { icon: "heart",  title: "Your Support",  text: "ขอบคุณที่คอยเป็นกำลังใจ" },
      { icon: "flower", title: "Just You",      text: "เพราะพี่คือคนพิเศษ" }
    ]
  },

  /* ---------- PAGE 5: Make A Wish ---------- */
  cake: {
    title: "Make A Wish For Your Special Day",
    subtitle: "หลับตาอธิษฐาน แล้วกดปุ่มเป่าเทียนให้ครบนะ",
    blowsRequired: 10,           // จำนวนครั้งที่ต้องกดเพื่อดับเทียน
    blowButton: "💨 เป่าเทียน!",
    wishTitle: "Happy Birthday! 🎂",
    wishLines: [
      "ขอให้พี่มีความสุขมาก ๆ",
      "ขอให้ทุกวันเต็มไปด้วยรอยยิ้ม",
      "และขอให้สิ่งที่พี่ตั้งใจไว้เป็นจริงนะ 💗"
    ],
    nextButton: "ไปหน้าสุดท้าย"
  },

  /* ---------- PAGE 6: Final Surprise ---------- */
  final: {
    title: "Thank You For Being Special",
    lines: [
      "นี่คือของขวัญเล็ก ๆ ที่ผมตั้งใจทำให้พี่",
      "ขอบคุณที่เข้ามาเป็นส่วนหนึ่งในความทรงจำ",
      "หวังว่าพี่จะชอบเซอร์ไพรส์เล็ก ๆ นี้นะ",
      "You Are Always Special 💗" // บรรทัดสุดท้ายจะแสดงเป็นตัวเขียนสวยงาม
    ],
    replayButton: "Replay"
  }
};