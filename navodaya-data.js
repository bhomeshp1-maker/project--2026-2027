/**
 * Navodaya Tuition Classes - Master Data & Seed Records
 * Conducted by Teacher: Shri Chander Prakash (श्री चंदर प्रकाश सर)
 * Specializing in Jawahar Navodaya Vidyalaya Selection Test (JNVST) & Academic Excellence
 */

const NAVODAYA_INITIAL_DATA = {
  // Teacher Chander Prakash Master Profile
  teacherProfile: {
    id: 'TCH-CP-001',
    name: 'श्री चंदर प्रकाश (Shri Chander Prakash)',
    shortName: 'चंदर प्रकाश सर (Chander Prakash Sir)',
    title: 'संस्थापक व मुख्य शिक्षक (Founder & Chief Mentor)',
    institution: 'नवोदय ट्यूशन क्लासेज (Navodaya Tuition Classes)',
    brand: 'Navodaya Buster Mentorship Academy',
    phone: '8239092704',
    whatsapp: '8239092704',
    email: 'chanderprakash.navodaya@gmail.com',
    experience: '15+ वर्ष का नवोदय प्रवेश परीक्षा व गणित शिक्षण अनुभव',
    specialization: 'JNVST प्रवेश परीक्षा (कक्षा 6 व 9), मानसिक योग्यता परीक्षण (Mental Ability), अंकगणित (Arithmetic Shortcuts) व भाषा परीक्षण',
    photo: 'images/chander-prakash.jpg',
    address: 'नवोदय ट्यूशन स्टडी सेंटर, मुख्य शाखा',
    motto: '"हर मेहनती छात्र को नवोदय के मुख्य द्वार तक पहुँचाना ही हमारा लक्ष्य है!"',
    totalSelections: '350+ छात्र नवोदय विद्यालयों में चयनित'
  },

  // Tuition Batches offered by Chander Prakash Sir
  batches: [
    {
      id: 'BATCH-JNVST-6',
      name: 'नवोदय प्रवेश परीक्षा 2026-27 (कक्षा 6 प्रवेश स्पेशल)',
      target: 'Class 5th Students targeting Class 6 JNVST',
      subjects: ['मानसिक योग्यता (Mental Ability)', 'अंकगणित (Arithmetic)', 'भाषा परीक्षण (Hindi/English)'],
      timings: 'प्रातः 07:00 AM - 08:30 AM & सायं 05:00 PM - 06:30 PM',
      badge: '🔥 सर्वाधिक लोकप्रिय बैच'
    },
    {
      id: 'BATCH-JNVST-9',
      name: 'नवोदय पार्श्व प्रवेश परीक्षा 2026-27 (कक्षा 9 प्रवेश स्पेशल)',
      target: 'Class 8th Students targeting Class 9 JNVST Lateral Entry',
      subjects: ['गणित (Mathematics)', 'सामान्य विज्ञान (Science)', 'अंग्रेजी व हिंदी भाषा'],
      timings: 'सायं 06:30 PM - 08:00 PM',
      badge: '🎯 सीमित सीटें'
    },
    {
      id: 'BATCH-MATHS-SPECIAL',
      name: 'अंकगणित व मानसिक योग्यता स्पीड-ट्रिक बैच',
      target: 'All Competitive & Academic Students',
      subjects: ['Speed Calculation', 'Vedic Maths Shortcuts', 'Reasoning Mastery'],
      timings: 'रविवार स्पेशल 10:00 AM - 12:30 PM',
      badge: '⚡ शॉर्टकट ट्रिक्स'
    }
  ],

  // Active Homework Assignments Given by Teacher Chander Prakash
  homework: [
    {
      id: 'HW-2026-001',
      title: 'मानसिक योग्यता: दर्पण प्रतिबिम्ब व जल प्रतिबिम्ब (Mirror & Water Images)',
      subject: 'मानसिक योग्यता (Mental Ability)',
      batchId: 'BATCH-JNVST-6',
      assignedDate: '2026-10-30',
      dueDate: '2026-11-02',
      maxMarks: 20,
      assignedBy: 'श्री चंदर प्रकाश सर',
      status: 'active',
      description: `प्यारे बच्चों, नीचे दिए गए 5 प्रश्नों को ध्यानपूर्वक अपनी रफ या फेयर कॉपी में हल करें और कॉपी का स्पष्ट फोटो खींचकर या उत्तर लिखकर यहाँ सबमिट करें:
1. अक्षर 'NAVODAYA' का लंबवत दर्पण प्रतिबिम्ब (Mirror Image) अपनी कॉपी में बनाएं।
2. यदि किसी घड़ी में 03:40 बज रहे हों, तो दर्पण में कितना समय दिखाई देगा? (सूत्र: 11:60 में से घटाएं)।
3. एक त्रिभुज जिसके शीर्ष पर वृत्त और नीचे वर्ग है, उसका जल प्रतिबिम्ब (Water Image) बनाकर दिखाएं।
4. विषम आकृति (Odd One Out) पहचानें: (A) वर्ग (B) आयत (C) वृत्त (D) समचतुर्भुज — कारण सहित उत्तर लिखें।
5. नवोदय प्रवेश परीक्षा में दर्पण प्रतिबिम्ब हल करने की 'बाएं से दाएं' बदलने वाली शॉर्टकट ट्रिक का संक्षेप में उल्लेख करें।`,
      referenceNote: 'नोट्स सेक्शन में Navodaya Buster ट्रिक शीट संख्या 4 का संदर्भ लें।'
    },
    {
      id: 'HW-2026-002',
      title: 'अंकगणित: ल.स.प. और म.स.प. (LCM & HCF) व्यावहारिक प्रश्न',
      subject: 'अंकगणित (Arithmetic)',
      batchId: 'BATCH-JNVST-6',
      assignedDate: '2026-10-29',
      dueDate: '2026-11-01',
      maxMarks: 25,
      assignedBy: 'श्री चंदर प्रकाश सर',
      status: 'active',
      description: `सभी छात्र नीचे दिए गए 5 महत्वपूर्ण अंकगणित प्रश्नों को चरणबद्ध (Step-by-Step) तरीके से हल करके कॉपी की फोटो अपलोड करें:
1. दो संख्याओं का म.स.प. (HCF) 12 है और ल.स.प. (LCM) 240 है। यदि पहली संख्या 48 है, तो दूसरी संख्या ज्ञात करें। (सूत्र: पहली × दूसरी = LCM × HCF)
2. वह छोटी से छोटी संख्या ज्ञात करें जिसे 15, 20 और 25 से भाग देने पर प्रत्येक दशा में 4 शेष बचे?
3. तीन घंटियां क्रमशः 12, 15 और 18 मिनट के अंतराल पर बजती हैं। यदि वे सुबह 9:00 बजे एक साथ बजीं हों, तो अगली बार कब एक साथ बजेंगी?
4. 1.2, 0.24 और 0.048 का म.स.प. (HCF) ज्ञात करें।
5. चार अंकों की वह बड़ी से बड़ी संख्या बताएं जो 12, 16 और 24 से पूर्णतः विभाजित हो जाए?`,
      referenceNote: 'विभाजन नियम और अभाज्य गुणनखंड विधि का सही प्रयोग करें।'
    },
    {
      id: 'HW-2026-003',
      title: 'भाषा परीक्षण: अपठित गद्यांश (Comprehension Passage 1) व विलोम शब्द',
      subject: 'भाषा परीक्षण (Language / Hindi)',
      batchId: 'BATCH-JNVST-6',
      assignedDate: '2026-10-28',
      dueDate: '2026-10-31',
      maxMarks: 15,
      assignedBy: 'श्री चंदर प्रकाश सर',
      status: 'active',
      description: `गद्यांश को पढ़ें और प्रश्नों के उत्तर लिखें:
"जवाहर नवोदय विद्यालय केवल एक आवासीय विद्यालय नहीं, बल्कि ग्रामीण प्रतिभाओं को तराशने की पावन तपोभूमि है। यहाँ देश के कोने-कोने से आए विद्यार्थी 'एक भारत, श्रेष्ठ भारत' की भावना को साकार करते हैं। कठिन परिश्रम, अनुशासन और गुरु के प्रति निष्ठा ही नवोदय में सफलता की कुंजी है।"
प्रश्न:
1. प्रस्तुत गद्यांश का उपयुक्त शीर्षक क्या हो सकता है?
2. नवोदय विद्यालय किस प्रकार के छात्रों को तराशने की तपोभूमि है?
3. निम्नलिखित शब्दों के विलोम शब्द लिखें: (क) परिश्रम (ख) सफलता (ग) ग्रामीण
4. 'अनुशासन' शब्द से एक प्रेरणादायक वाक्य बनाएं।`,
      referenceNote: 'सुंदर व स्पष्ट हस्तलेख (Handwriting) में उत्तर प्रस्तुत करें।'
    },
    {
      id: 'HW-2026-004',
      title: 'नवोदय स्पेशल वीकली मॉक टेस्ट सेट 1 (Mental Ability 40 Questions)',
      subject: 'मॉक टेस्ट (Full Practice Set)',
      batchId: 'BATCH-JNVST-6',
      assignedDate: '2026-10-25',
      dueDate: '2026-10-28',
      maxMarks: 50,
      assignedBy: 'श्री चंदर प्रकाश सर',
      status: 'completed',
      description: `वीकली टेस्ट सेट: सभी 40 प्रश्नों का ओएमआर शीट (OMR Sheet) अथवा अपनी कॉपी में हल करके उत्तर तालिका (Answer Key) अपलोड करें।
- भाग 1: असंगत अलग करना (Odd-Man Out) 4 प्रश्न
- भाग 2: चित्र मिलान (Figure Matching) 4 प्रश्न
- भाग 3: पैटर्न पूरा करना (Pattern Completion) 4 प्रश्न
- भाग 4: आकृति श्रृंखला (Figure Series) 4 प्रश्न
- भाग 5: सादृश्यता (Analogy) 4 प्रश्न
- भाग 6: ज्यामितीय चित्र (Geometric Figures) 4 प्रश्न
- भाग 7: दर्पण प्रतिबिम्ब (Mirror Image) 4 प्रश्न
- भाग 8: मोड़ना व छेदना (Paper Punching) 4 प्रश्न
- भाग 9: स्थान दृश्य (Space Visualization) 4 प्रश्न
- भाग 10: सन्निहित आकृति (Embedded Figures) 4 प्रश्न`,
      referenceNote: 'समय सीमा: 60 मिनट। घड़ी देखकर ईमानदारी से हल करें।'
    }
  ],

  // Registered Students (who log in with Name & Phone Number)
  students: [
    {
      id: 'NVT-2026-001',
      name: 'राहुल कुमार वर्मा (Rahul Verma)',
      phone: '9876501234',
      whatsapp: '9876501234',
      batch: 'नवोदय प्रवेश परीक्षा (कक्षा 6 बैच)',
      classYear: 'Class 5th',
      targetJnv: 'JNV Varanasi (UP)',
      house: 'aravali',
      joinedAt: '2026-10-15T09:30:00.000Z',
      lastActive: 'आज, 02:15 PM',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80',
      totalSubmitted: 3,
      avgScore: '92%'
    },
    {
      id: 'NVT-2026-002',
      name: 'प्रिया कुमारी (Priya Kumari)',
      phone: '9123456780',
      whatsapp: '9123456780',
      batch: 'नवोदय प्रवेश परीक्षा (कक्षा 6 बैच)',
      classYear: 'Class 5th',
      targetJnv: 'JNV Patna (Bihar)',
      house: 'nilgiri',
      joinedAt: '2026-10-18T11:00:00.000Z',
      lastActive: 'आज, 11:45 AM',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      totalSubmitted: 3,
      avgScore: '96%'
    },
    {
      id: 'NVT-2026-003',
      name: 'अमन शर्मा (Aman Sharma)',
      phone: '9829011223',
      whatsapp: '9829011223',
      batch: 'नवोदय प्रवेश परीक्षा (कक्षा 9 पार्श्व प्रवेश)',
      classYear: 'Class 8th',
      targetJnv: 'JNV Jaipur (Rajasthan)',
      house: 'shivalik',
      joinedAt: '2026-10-20T14:10:00.000Z',
      lastActive: 'कल, 06:30 PM',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      totalSubmitted: 2,
      avgScore: '88%'
    },
    {
      id: 'NVT-2026-004',
      name: 'नेहा देशमुख (Neha Deshmukh)',
      phone: '9422099887',
      whatsapp: '9422099887',
      batch: 'नवोदय प्रवेश परीक्षा (कक्षा 6 बैच)',
      classYear: 'Class 5th',
      targetJnv: 'JNV Pune (Maharashtra)',
      house: 'udaygiri',
      joinedAt: '2026-10-22T16:20:00.000Z',
      lastActive: 'आज, 01:10 PM',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80',
      totalSubmitted: 2,
      avgScore: '90%'
    }
  ],

  // Student Homework Submissions (Students submitting homework via website)
  submissions: [
    {
      id: 'SUB-2026-001',
      homeworkId: 'HW-2026-001',
      homeworkTitle: 'मानसिक योग्यता: दर्पण प्रतिबिम्ब व जल प्रतिबिम्ब (Mirror & Water Images)',
      studentId: 'NVT-2026-001',
      studentName: 'राहुल कुमार वर्मा (Rahul Verma)',
      studentPhone: '9876501234',
      submittedAt: '2026-10-31T09:15:00.000Z',
      answerText: `प्रणाम चंदर प्रकाश सर,
मैंने दर्पण प्रतिबिम्ब के सभी 5 प्रश्न हल कर लिए हैं:
1. NAVODAYA का दर्पण प्रतिबिम्ब कॉपी में बना दिया है।
2. घड़ी में 3:40 का दर्पण प्रतिबिम्ब: 11:60 - 03:40 = 08:20 बजेगा।
3. जल प्रतिबिम्ब में आकृति ऊपर-नीचे उल्टी हो जाती है।
4. विषम आकृति (C) वृत्त है, क्योंकि बाकी तीनों सरल रेखाओं (बहुभुज) से बनी हैं।
5. शॉर्टकट ट्रिक: बाएं का दायां और दाएं का बायां बदलता है, पर ऊंचाई समान रहती है।`,
      fileAttachment: null,
      status: 'graded',
      marksObtained: 19,
      maxMarks: 20,
      teacherFeedback: 'अत्यंत सराहनीय प्रयास राहुल! घड़ी वाला सूत्र 11:60 - 3:40 = 8:20 बिल्कुल सटीक है। प्रश्न 1 के अक्षर स्पष्ट हैं। शाबाश! — चंदर प्रकाश सर',
      gradedAt: '2026-10-31T11:30:00.000Z',
      gradedBy: 'श्री चंदर प्रकाश सर'
    },
    {
      id: 'SUB-2026-002',
      homeworkId: 'HW-2026-002',
      homeworkTitle: 'अंकगणित: ल.स.प. और म.स.प. (LCM & HCF) व्यावहारिक प्रश्न',
      studentId: 'NVT-2026-002',
      studentName: 'प्रिया कुमारी (Priya Kumari)',
      studentPhone: '9123456780',
      submittedAt: '2026-10-30T16:40:00.000Z',
      answerText: `आदरणीय चंदर प्रकाश सर, अंकगणित होमवर्क के हल:
प्रश्न 1:
पहली संख्या × दूसरी संख्या = LCM × HCF
48 × दूसरी संख्या = 240 × 12
दूसरी संख्या = (240 × 12) / 48 = 60. अतः दूसरी संख्या = 60 उत्तर।
प्रश्न 2:
15, 20, 25 का LCM = 300. अभीष्ट संख्या = 300 + 4 = 304 उत्तर।
प्रश्न 3:
12, 15, 18 का LCM = 180 मिनट = 3 घंटे। 9:00 AM + 3 घंटे = दोपहर 12:00 बजे एक साथ बजेंगी।
प्रश्न 4:
1.2, 0.24, 0.048 को 1000 से गुणा करने पर = 1200, 240, 48.
म.स.प.(1200, 240, 48) = 48. अतः HCF = 48 / 1000 = 0.048 उत्तर।
प्रश्न 5:
संख्या = 9984.`,
      fileAttachment: null,
      status: 'graded',
      marksObtained: 25,
      maxMarks: 25,
      teacherFeedback: 'शत-प्रतिशत सही हल! प्रिया, तुम्हारे अंकगणित के स्टेप्स बहुत साफ और स्पष्ट हैं। 25 में से पूरे 25 अंक! ऐसे ही मेहनत करती रहो। — चंदर प्रकाश सर',
      gradedAt: '2026-10-30T19:00:00.000Z',
      gradedBy: 'श्री चंदर प्रकाश सर'
    },
    {
      id: 'SUB-2026-003',
      homeworkId: 'HW-2026-003',
      homeworkTitle: 'भाषा परीक्षण: अपठित गद्यांश (Comprehension Passage 1) व विलोम शब्द',
      studentId: 'NVT-2026-001',
      studentName: 'राहुल कुमार वर्मा (Rahul Verma)',
      studentPhone: '9876501234',
      submittedAt: '2026-10-29T18:20:00.000Z',
      answerText: `भाषा परीक्षण गद्यांश उत्तर:
1. उपयुक्त शीर्षक: "जवाहर नवोदय विद्यालय: ग्रामीण प्रतिभाओं की पावन भूमि"
2. नवोदय विद्यालय ग्रामीण क्षेत्र के प्रतिभावान विद्यार्थियों को तराशने की तपोभूमि है।
3. विलोम शब्द:
(क) परिश्रम - आलस्य
(ख) सफलता - असफलता
(ग) ग्रामीण - शहरी / नागरिक
4. वाक्य: "कठोर अनुशासन और नियमित अध्ययन से कोई भी विद्यार्थी अपने जीवन का सबसे बड़ा लक्ष्य प्राप्त कर सकता है।"`,
      fileAttachment: null,
      status: 'graded',
      marksObtained: 15,
      maxMarks: 15,
      teacherFeedback: 'बहुत सुंदर वाक्य रचना और उत्तम शीर्षक! पूरे 15/15 अंक। — चंदर प्रकाश सर',
      gradedAt: '2026-10-30T10:00:00.000Z',
      gradedBy: 'श्री चंदर प्रकाश सर'
    },
    {
      id: 'SUB-2026-004',
      homeworkId: 'HW-2026-001',
      homeworkTitle: 'मानसिक योग्यता: दर्पण प्रतिबिम्ब व जल प्रतिबिम्ब (Mirror & Water Images)',
      studentId: 'NVT-2026-004',
      studentName: 'नेहा देशमुख (Neha Deshmukh)',
      studentPhone: '9422099887',
      submittedAt: '2026-10-31T12:00:00.000Z',
      answerText: `नमस्ते चंदर प्रकाश सर!
मैंने आज दर्पण प्रतिबिम्ब के सभी प्रश्न हल किए हैं।
1. NAVODAYA चित्र बना लिया है।
2. 11:60 - 3:40 = 8:20
3. जल प्रतिबिम्ब उल्टा होता है।
4. वृत्त रेखाओं से नहीं बनता।
कृपया जांच कर मार्गदर्शन करें। धन्यवाद सर!`,
      fileAttachment: null,
      status: 'submitted',
      marksObtained: null,
      maxMarks: 20,
      teacherFeedback: null,
      gradedAt: null,
      gradedBy: null
    }
  ],

  // Teacher Announcements & Notices Posted by Chander Prakash Sir
  teacherNotices: [
    {
      id: 'NOT-001',
      title: '📢 रविवार महा-मॉक टेस्ट (Sunday Grand Test - 80 Questions)',
      date: '2026-10-31',
      time: '10:00 AM',
      author: 'श्री चंदर प्रकाश सर (Navodaya Tuition)',
      content: 'सभी प्रिय छात्र-छात्राओं को सूचित किया जाता है कि इस रविवार प्रातः 10:00 बजे नवोदय प्रवेश परीक्षा का हूबहू 80 प्रश्नों वाला फुल टेस्ट होगा (मानसिक योग्यता: 40, अंकगणित: 20, भाषा: 20)। सभी छात्र समय से वेबसाइट पर लॉगिन होकर प्रश्न पत्र हल करें। सर्वश्रेष्ठ 3 छात्रों को विशेष पुरस्कार दिया जाएगा!',
      badge: 'महत्वपूर्ण सूचना (Urgent)',
      type: 'exam'
    },
    {
      id: 'NOT-002',
      title: '⚡ अंकगणित शॉर्टकट ट्रिक्स की विशेष ऑनलाइन क्लास',
      date: '2026-10-30',
      time: '05:30 PM',
      author: 'श्री चंदर प्रकाश सर',
      content: 'कल सायं 5:30 बजे अंकगणित में साधारण ब्याज (Simple Interest) और लाभ-हानि (Profit & Loss) के बिना पेन उठाए 10 सेकंड में उत्तर निकालने वाली जादुई ट्रिक्स सिखाई जाएंगी। सभी छात्र अपनी कॉपी-कलम तैयार रखें।',
      badge: 'लाइव क्लास (Live Class)',
      type: 'class'
    },
    {
      id: 'NOT-003',
      title: '📝 होमवर्क सबमिशन नियम व दिशानिर्देश',
      date: '2026-10-28',
      time: '11:00 AM',
      author: 'श्री चंदर प्रकाश सर',
      content: 'सभी विद्यार्थी ध्यान दें: दिया गया होमवर्क नियत तिथि से पहले इस वेबसाइट के "छात्र पोर्टल" में जाकर सबमिट करें। आप कॉपी का फोटो अपलोड कर सकते हैं अथवा उत्तर बॉक्स में टाइप कर सकते हैं। सभी सबमिशन व्यक्तिगत रूप से चंदर प्रकाश सर द्वारा जांचे जाते हैं।',
      badge: 'नियम (Guidelines)',
      type: 'notice'
    }
  ],

  // Study Notes & PDFs Curated by Chander Prakash Sir
  notes: [
    {
      id: 'NOTE-CP-01',
      title: 'नवोदय बस्टर: मानसिक योग्यता 10 अध्याय संपूर्ण फॉर्मूला व ट्रिक्स',
      subject: 'मानसिक योग्यता (Mental Ability)',
      classLevel: 'JNVST Class 6 & 9',
      category: 'Navodaya Buster Special',
      fileSize: '5.4 MB',
      fileType: 'PDF',
      description: 'शिक्षक चंदर प्रकाश सर द्वारा संकलित मानसिक योग्यता के सभी 10 प्रकार के प्रश्नों की 100% सटीक हल करने की शॉर्टकट ट्रिक्स और पिछले 10 वर्षों के हल प्रश्न।',
      pages: 45,
      downloadCount: 1420,
      uploader: 'श्री चंदर प्रकाश सर (Navodaya Tuition)',
      date: '28 Oct 2026',
      contentPreview: `NAVODAYA BUSTER SPECIAL MENTAL ABILITY GUIDE
Mentor: Shri Chander Prakash Sir (Navodaya Tuition Classes)

10 CHAPTER MASTERY BY CHANDER PRAKASH SIR:
1. Odd-Man Out (असंगत अलग करना): 
   - 4 आकृतियों में से 3 में कोई न कोई समानता होती है।
   - रेखाओं की संख्या, घूर्णन (Rotation), छायांकन (Shading) और आंतरिक विभाजन पर ध्यान दें।
2. Figure Matching (समान आकृति खोज):
   - मुख्य चित्र की एक-एक रेखा और बिन्दु का विकल्प से मिलान करें।
3. Pattern Completion (पैटर्न पूरा करना):
   - समरूपता (Symmetry) का नियम: यदि ऊपर बायां भाग दर्पण है तो नीचे दायां भाग भी प्रतिबिम्ब होगा।
4. Figure Series (आकृति श्रृंखला):
   - दक्षिणावर्त (Clockwise 45°/90°) और वामावर्त (Anticlockwise) घूर्णन को पहचानें।
5. Analogy (सादृश्यता):
   - पहली और दूसरी आकृति में जो संबंध है, वही तीसरी और चौथी में लागू होगा।
6. Geometrical Figure Completion (ज्यामितीय आकृति पूर्ति):
   - त्रिभुज, वर्ग या वृत्त को पूरा करने वाला टुकड़ा खोजें।
7. Mirror Images (दर्पण प्रतिबिम्ब):
   - बायां -> दायां, दायां -> बायां। ऊपर-नीचे स्थिर रहता है।
8. Space Visualization (स्थान दृश्य):
   - कटे हुए टुकड़ों को जोड़कर बनने वाली संपूर्ण आकृति की पहचान।
9. Embedded Figure (सन्निहित आकृति):
   - छिपी हुई आकृति को खोजना।

"नवोदय में चयन आपकी मेहनत और सही मार्गदर्शन से ही संभव है!" - चंदर प्रकाश सर`
    },
    {
      id: 'NOTE-CP-02',
      title: 'अंकगणित शॉर्टकट सूत्र संग्रह (20 महत्वपूर्ण अध्यायों का सार)',
      subject: 'अंकगणित (Arithmetic)',
      classLevel: 'JNVST Class 6 & 9',
      category: 'Maths Special',
      fileSize: '3.8 MB',
      fileType: 'PDF',
      description: 'संख्या पद्धति, ल.स.प.-म.स.प., भिन्न, दशमलव, प्रतिशत, लाभ-हानि, साधारण ब्याज, समय-दूरी और क्षेत्रफल के त्वरित सूत्र।',
      pages: 38,
      downloadCount: 1180,
      uploader: 'श्री चंदर प्रकाश सर (Navodaya Tuition)',
      date: '25 Oct 2026',
      contentPreview: `ARITHMETIC SHORTCUT FORMULAS BY CHANDER PRAKASH SIR
Navodaya Tuition Classes

1. संख्या पद्धति (Number System):
   - प्रथम n प्राकृत संख्याओं का योग = [n(n + 1)] / 2
   - प्रथम n सम संख्याओं का योग = n(n + 1)
   - प्रथम n विषम संख्याओं का योग = n^2

2. ल.स.प. व म.स.प. (LCM & HCF):
   - पहली संख्या × दूसरी संख्या = LCM × HCF
   - भिन्नों का LCM = (अंशों का LCM) / (हरों का HCF)
   - भिन्नों का HCF = (अंशों का HCF) / (हरों का LCM)

3. प्रतिशत व लाभ-हानि (Profit & Loss):
   - लाभ % = (लाभ / क्रय मूल्य) × 100
   - हानि % = (हानि / क्रय मूल्य) × 100
   - विक्रय मूल्य = क्रय मूल्य × [(100 ± लाभ या हानि%) / 100]

4. साधारण ब्याज (Simple Interest):
   - साधारण ब्याज (SI) = (मूलधन P × दर R × समय T) / 100
   - मिश्रधन (Amount A) = P + SI

5. चाल, दूरी व समय (Speed, Distance, Time):
   - चाल = दूरी / समय
   - km/h से m/s में बदलने के लिए: (चाल × 5/18)
   - m/s से km/h में बदलने के लिए: (चाल × 18/5)`
    },
    {
      id: 'NOTE-CP-03',
      title: 'नवोदय प्रवेश परीक्षा 2026 संपूर्ण मॉडल प्रश्न पत्र (हल सहित)',
      subject: 'मॉडल पेपर (Mock Paper)',
      classLevel: 'JNVST Class 6',
      category: 'Model Papers',
      fileSize: '6.2 MB',
      fileType: 'PDF',
      description: 'नवीनतम परीक्षा पैटर्न पर आधारित पूर्ण 80 प्रश्नों का मॉडल टेस्ट पेपर जिसमें व्याख्या सहित विस्तृत उत्तर कुंजी दी गई है।',
      pages: 52,
      downloadCount: 1650,
      uploader: 'श्री चंदर प्रकाश सर',
      date: '20 Oct 2026',
      contentPreview: `JNVST 2026 COMPLETE MODEL QUESTION PAPER
Navodaya Tuition Classes - Shri Chander Prakash Sir
Full Marks: 100 | Questions: 80 | Duration: 2 Hours

Section 1: Mental Ability (40 Qs - 50 Marks)
Section 2: Arithmetic Test (20 Qs - 25 Marks)
Section 3: Language Test (20 Qs - 25 Marks)

"सभी 80 प्रश्नों को निर्धारित 120 मिनट में हल करने का अभ्यास करें।"
विस्तृत हल और उत्तर कुंजी अंतिम पृष्ठों पर संलग्न है।`
    }
  ],

  // Teachers Wall Data
  teachers: [
    {
      id: 'TCH-000',
      name: 'श्री चंदर प्रकाश (Shri Chander Prakash)',
      post: 'संस्थापक व मुख्य शिक्षक (Navodaya Tuition Classes)',
      jnv: 'नवोदय ट्यूशन क्लासेस हेड सेंटर',
      photo: 'images/chander-prakash.jpg',
      quote: 'नवोदय प्रवेश परीक्षा में सफलता केवल सही रणनीति, निरंतर अभ्यास और शिक्षक के मार्गदर्शन से मिलती है। नवोदय ट्यूशन क्लास के प्रत्येक विद्यार्थी का चयन सुनिश्चित करना ही हमारा संकल्प है!',
      experience: '15+ वर्ष - Navodaya Entrance & Maths Specialist',
      isFeatured: true,
      tag: 'मुख्य शिक्षक (Head Mentor)',
      pranamCount: 890
    },
    {
      id: 'TCH-001',
      name: 'Shri R. K. Sharma',
      post: 'PGT Mathematics & Senior Guide',
      jnv: 'JNV Varanasi',
      photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
      quote: 'गणित केवल अंकों का खेल नहीं, जीवन में सही निर्णय लेने का अनुशासन है।',
      experience: '22 Years Experience',
      pranamCount: 245
    },
    {
      id: 'TCH-002',
      name: 'Smt. Sunita Verma',
      post: 'PGT Hindi & Language Specialist',
      jnv: 'JNV Lucknow',
      photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
      quote: 'भाषा पर पकड़ और स्पष्ट व्याकरण नवोदय प्रवेश परीक्षा में पूरे 25 अंक दिलाते हैं।',
      experience: '18 Years of Teaching',
      pranamCount: 310
    }
  ],

  // Group Chat Messages
  chatMessages: [
    {
      id: 'MSG-000',
      senderName: 'श्री चंदर प्रकाश सर (Teacher)',
      house: 'aravali',
      isOfficial: true,
      role: 'मुख्य शिक्षक (Chander Prakash Sir)',
      avatar: 'images/chander-prakash.jpg',
      text: 'जय नवोदय! सभी प्यारे छात्र-छात्राओं का नवोदय ट्यूशन क्लास में हार्दिक स्वागत है। जिन छात्रों ने आज का दर्पण प्रतिबिम्ब और अंकगणित का होमवर्क अभी तक सबमिट नहीं किया है, वे आज शाम 7 बजे से पहले अवश्य सबमिट कर दें। किसी भी प्रश्न में कोई शंका हो तो यहाँ बेझिझक पूछें! 📚✨',
      channel: 'all',
      time: '09:00 AM',
      likes: 84
    },
    {
      id: 'MSG-001',
      senderName: 'राहुल कुमार वर्मा (Rahul Verma)',
      house: 'aravali',
      isOfficial: false,
      role: 'Student (Class 6 Batch)',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80',
      text: 'प्रणाम चंदर प्रकाश सर! मैंने दर्पण प्रतिबिम्ब और ल.स.प. दोनों होमवर्क वेबसाइट पर सबमिट कर दिए हैं। सर, 11:60 वाली ट्रिक से घड़ी वाला सवाल केवल 5 सेकंड में हल हो गया!',
      channel: 'all',
      time: '09:40 AM',
      likes: 28
    },
    {
      id: 'MSG-002',
      senderName: 'प्रिया कुमारी (Priya Kumari)',
      house: 'nilgiri',
      isOfficial: false,
      role: 'Student (Class 6 Batch)',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      text: 'सर रविवार के 80 प्रश्नों वाले ग्रैंड टेस्ट की तैयारी चल रही है। क्या हम ओएमआर शीट पर भर कर फोटो भेज सकते हैं?',
      channel: 'study',
      time: '10:15 AM',
      likes: 21
    },
    {
      id: 'MSG-003',
      senderName: 'श्री चंदर प्रकाश सर (Teacher)',
      house: 'aravali',
      isOfficial: true,
      role: 'मुख्य शिक्षक (Chander Prakash Sir)',
      avatar: 'images/chander-prakash.jpg',
      text: 'हाँ प्रिया बिल्कुल! ओएमआर शीट भर कर उसकी साफ फोटो खींचकर आप होमवर्क सबमिशन फॉर्म में अपलोड कर सकती हैं। इससे वास्तविक नवोदय परीक्षा का अभ्यास होगा।',
      channel: 'study',
      time: '10:20 AM',
      likes: 35
    }
  ],

  // Navodaya Routine
  dailyRoutine: [
    { time: '06:00 AM', title: 'Self Study & Formula Revision (प्रातः अध्ययन)', desc: 'Revise formulas, table up to 30, and mental ability rules before sunrise.' },
    { time: '07:00 AM', title: 'Morning Tuition Batch (चंदर प्रकाश सर क्लास)', desc: 'Live concept teaching, interactive shortcut tricks, and doubt solving.' },
    { time: '09:00 AM', title: 'School / Academic Study (नियमित स्कूल)', desc: 'School classes and foundational curriculum mastery.' },
    { time: '04:00 PM', title: 'Homework Solving & Practice (गृहकार्य समय)', desc: 'Solve homework questions assigned by Chander Prakash Sir on this portal.' },
    { time: '05:30 PM', title: 'Evening Practice & Speed Test (अभ्यास सत्र)', desc: 'Speed drill: 20 arithmetic problems in 25 minutes.' },
    { time: '07:30 PM', title: 'Homework Submission on Portal (सबमिशन)', desc: 'Upload answers and notebook photos to Teacher Chander Prakash on portal.' },
    { time: '09:00 PM', title: 'Review Feedback & Rest (सर का मार्गदर्शन)', desc: 'Check marks and teacher feedback, revise mistakes before sleeping.' }
  ]
};
