/* ========================================
   GreenConnect - Main Application
   Thai Agricultural Platform
   ======================================== */

// ========================================
// Clean URL (เปลี่ยนแถบ URL ด้านบนให้สวยงาม)
// ========================================
function formatCoolURL() {
    // ทำงานเฉพาะตอนเปิดผ่าน Server (http/https) ไม่ทำงานตอนเปิดแบบ file:///
    if (window.location.protocol === 'file:') return;

    const path = window.location.pathname;
    const params = new URLSearchParams(window.location.search);

    if (path.endsWith('index.html') || path === '/') {
        window.history.replaceState({}, '', 'home');
    } 
    else if (path.endsWith('region.html')) {
        window.history.replaceState({}, '', 'regions');
    } 
    else if (path.endsWith('factories.html')) {
        const region = params.get('region');
        if (region) {
            window.history.replaceState({}, '', `factories-${region}`);
        }
    } 
    else if (path.endsWith('factory-detail.html')) {
        const id = params.get('id');
        if (id) {
            window.history.replaceState({}, '', `detail-${id}`);
        }
    }
}

// เรียกใช้งานฟังก์ชันด้านบนทันทีที่หน้าเว็บโหลดเสร็จ
window.addEventListener('load', formatCoolURL);

// ========================================
// Data: Regions & Provinces
// ========================================
const REGIONS = [
    {
        id: 'north',
        name: 'ภาคเหนือ',
        icon: 'mountain',
        description: 'อากาศเย็น เหมาะปลูกพืชผลสภาพอากาศเย็น เช่น ชา กาแฟ ผลไม้สภาพอากาศเย็น',
        provinces: ['เชียงใหม่', 'เชียงราย', 'ลำพูน', 'ลำปาง', 'แม่ฮ่องสอน', 'น่าน', 'พะเยา', 'แพร่', 'ตาก', 'กำแพงเพชร', 'พิษณุโลก', 'เพชรบูรณ์', 'สุโขทัย', 'อุttaradิตถ์', 'อุตรดิตถ์'],
        factoryCount: 28
    },
    {
        id: 'northeast',
        name: 'ภาคตะวันออกเฉียงเหนือ (อีสาน)',
        icon: 'rice',
        description: 'พื้นที่กว้างขวาง เป็นแหล่งผลิตข้าว กระดี่ ถั่วเหลือง ข้าวโพด สากลหลักของประเทศ',
        provinces: ['นครราชสีมา', 'บุรีรัมย์', 'สุรินทร์', 'ศรีสะเกษ', 'อุบลราชธานี', 'ยโสธร', 'ชัยภูมิ', 'ขอนแก่น', 'มหาสารคาม', 'ร้อยเอ็ด', 'กาฬสินธุ์', 'สกลนคร', 'นครพนม', 'มุกดาหาร', 'หนองบัวลำภู', 'อำนาจเจริญ', 'บึงกาฬ', 'เลย'],
        factoryCount: 42
    },
    {
        id: 'central',
        name: 'ภาคกลาง',
        icon: 'factory',
        description: 'บริเวณลุ่มแม่น้ำเจ้าพระยา โรงงานอุตสาหกรรมแปรรูปเกษตรนานาจำนวนมาก ใกล้ท่าอากาศยานและท่าเรือ',
        provinces: ['กรุงเทพมหานคร', 'นนทบุรี', 'ปทุมธานี', 'สมุทรปราการ', 'พระนครศรีอยุธยา', 'อ่างทอง', 'สิงห์บุรี', 'ลพบุรี', 'สระบุรี', 'ชัยนาท', 'นครสวรรค์', 'อุทัยธานี', 'กำแพงเพชร', 'พิจิตร', 'เพชรบูรณ์', 'สุพรรณบุรี', 'นครปฐม', 'ราชบุรี', 'กาญจนบุรี', 'สมุทรสาคร', 'สมุทรสงคราม'],
        factoryCount: 35
    },
    {
        id: 'east',
        name: 'ภาคตะวันออก',
        icon: 'fruit',
        description: 'เหมาะปลูกผลไม้เขตร้อน เช่น ทุเรียน มังคุด ลองกอง รำบูตัน และพืชเศรษฐกิจอย่างพารา ยาง',
        provinces: ['ฉะเชิงเทรา', 'ระยอง', 'จันทบุรี', 'ตราด', 'สระแก้ว', 'ปราจีนบุรี', 'นครนายก', 'ชลบุรี'],
        factoryCount: 18
    },
    {
        id: 'west',
        name: 'ภาคตะวันตก',
        icon: 'water',
        description: 'มีแม่น้ำและเขื่อนใหญ่ เน้นพืชผลสำหรับอุตสาหกรรม เช่น อ้อย กระดี่ และพืชพลังงาน',
        provinces: ['กาญจนบุรี', 'ตาก', 'ประจวบคีรีขันธ์', 'เพชรบุรี', 'ราชบุรี'],
        factoryCount: 12
    },
    {
        id: 'south',
        name: 'ภาคใต้',
        icon: 'palm',
        description: 'แหล่งผลิตพารา ยาง มันฝรั่ง อ้อย น้ำมันปาล์ม และผลไม้ใต้ดัง เช่น สตอ り อ.longan',
        provinces: ['นครศรีธรรมราช', 'กระบี่', 'พังงา', 'ภูเก็ต', 'สุราษฎร์ธานี', 'ระนอง', 'ชุมพร', 'สงขลา', 'สตูล', 'ตรัง', 'พัทลุง', 'ปัตตานี', 'ยะลา', 'นราธิวาส'],
        factoryCount: 15
    }
];

const PROVINCE_TO_REGION = {};
REGIONS.forEach(region => {
    region.provinces.forEach(province => {
        PROVINCE_TO_REGION[province] = region.id;
    });
});

// ========================================
// Data: Mock Factories
// ========================================
const FACTORIES = [
    // North
    {
        id: 'factory-1',
        name: 'บริษัท พลังงานชีวมวลภาคเหนือ จำกัด',
        region: 'north',
        province: 'เชียงใหม่',
        address: '99 หมู่ 3 ต.สันกำแพง อ.สันกำแพง จ.เชียงใหม่ 50130',
        phone: '053-123-456',
        mobile: '081-234-5678',
        line: '@northbiomass',
        email: 'info@northbiomass.co.th',
        website: 'https://northbiomass.co.th',
        type: 'processed',
        mainCrops: ['ข้าวโพด', 'กระดี่', 'ข้าว'],
        allCrops: ['ข้าวโพด (ลำต้น/ใบ)', 'กระดี่ (ซาก/เปลือก)', 'ข้าว (เปลือก/ฟาง)', 'ถั่วเหลือง (ซาก)'],
        conditions: [
            'ความชื้นไม่เกิน 15%',
            'ไม่มีสิ่งปนเปื้อน (หิน ดิน พลาสติก)',
            'ส่งมอบที่โรงงานเอง หรือมีรถรับพื้นที่ 50 กม.',
            'น้ำหนักขั้นต่ำ 1 ตัน/ครั้ง'
        ],
        logistics: {
            transport: 'มีรถรับบริเวณ 50 กม. (ค่าขนส่งหักที่ราคาซื้อ)',
            payment: 'โอนเงินภายใน 7 วันทำการ หลังตรวจคุณภาพ',
            qualityCheck: 'ตรวจคุณภาพที่โรงงาน (ความชื้น ความสะอาด)'
        },
        notes: 'รับซื้อตลอดปี ราคาปรับตามตลาด โปรดติดต่อสอบถามราคาก่อนส่ง',
        verifiedDate: '2025-01-15'
    },
    {
        id: 'factory-2',
        name: 'โรงงานปุ๋ยอินทรีย์ธรรมชาติ ไฮแลนด์',
        region: 'north',
        province: 'เชียงราย',
        address: '45 หมู่ 7 ต.ริมโขง อ.เวียงแก่น จ.เชียงราย 57140',
        phone: '053-789-012',
        mobile: '089-876-5432',
        line: '@highlandorganic',
        email: 'contact@highlandorganic.com',
        website: '',
        type: 'raw',
        mainCrops: ['กาแฟ', 'ชา', 'ผลไม้สภาพอากาศเย็น'],
        allCrops: ['กาแฟ (เปลือก/เนื้อผล)', 'ชา (ใบ/กิ่ง)', 'ส้ม/มะนาว (เปลือก/ซาก)', 'อะโวคาโด (เปลือก/เมล็ด)'],
        conditions: [
            'เฉพาะซากจากเกษตรอินทรีย์/ปลอดสารเคมี',
            'แยกประเภทซากให้ชัดเจน',
            'ส่งภายใน 48 ชม. หลังเก็บเกี่ยว'
        ],
        logistics: {
            transport: 'เกษตรกรส่งเอง (มีจุดรวมรับในแต่ละอำเภอ)',
            payment: 'จ่ายเงินสด/โอนทันทีหลังชั่งน้ำหนัก',
            qualityCheck: 'ตรวจสารเคมีคงเหลือสุ่ม'
        },
        notes: 'เน้นการเกษตรอินทรีย์ มีโปรแกรมอบรมทำปุ๋ยเอง',
        verifiedDate: '2025-02-20'
    },
    {
        id: 'factory-3',
        name: 'บริษัท ไอซ์ครีม ผลไม้ภาคเหนือ จำกัด',
        region: 'north',
        province: 'ลำปาง',
        address: '123 ถ.สุขุมวิท ต.วังเหนือ อ.เมือง จ.ลำปาง 52000',
        phone: '054-222-333',
        mobile: '085-555-6666',
        line: '@northfruitice',
        email: 'order@northfruitice.com',
        website: 'https://northfruitice.com',
        type: 'both',
        mainCrops: ['ลองกอง', 'มะม่วง', 'ส้ม'],
        allCrops: ['ลองกอง (เนื้อผล)', 'มะม่วง (เนื้อผล)', 'ส้ม (เนื้อผล/น้ำ)', 'ลิ้นจี่ (เนื้อผล)'],
        conditions: [
            'ผลไม้สุกพอดี ไม่เน่า ไม่บุบ',
            'ขนาดและน้ำหนักตามมาตรฐาน',
            'ไม่มีผลกระทบจากสารเคมีเกินเกณฑ์'
        ],
        logistics: {
            transport: 'มีรถเย็นรับบริเวณ 100 กม.',
            payment: 'โอนเงิน 15 วัน (Net 15)',
            qualityCheck: 'ตรวจความหวาน (Brix) ขนาด ลักษณะภายนอก'
        },
        notes: 'รับผลไม้ฤดูกาล มีสัญญาซื้อขายล่วงหน้าได้',
        verifiedDate: '2025-01-10'
    },

    // Northeast
    {
        id: 'factory-4',
        name: 'บริษัท พลังงานอีสาน จำกัด (มหาชน)',
        region: 'northeast',
        province: 'นครราชสีมา',
        address: '888 หมู่ 1 ต.ชุมพล อ.เมือง จ.นครราชสีมา 30000',
        phone: '044-555-666',
        mobile: '086-111-2222',
        line: '@isanenergy',
        email: 'info@isanenergy.plc',
        website: 'https://isanenergy.plc',
        type: 'processed',
        mainCrops: ['กระดี่', 'ข้าวโพด', 'ข้าว'],
        allCrops: ['กระดี่ (ลำต้น/ใบ/เปลือก)', 'ข้าวโพด (คาบ/ลำต้น/ใบ)', 'ข้าว (ฟาง/เปลือก)', 'ถั่วเหลือง (ซาก)', 'อ้อย (ใบ/ยอด)'],
        conditions: [
            'ความชื้นไม่เกิน 18%',
            'ขนาดลำต้น/ใบ ตัดสั้นไม่เกิน 50 ซม.',
            'ไม่มีดินหินปนปน > 2%',
            'รับทุกวัน เวลา 08:00-17:00 น.'
        ],
        logistics: {
            transport: 'มีรถ 10 ล้อ/6 ล้อ รับพื้นที่ 80 กม. (ค่าขนส่ง 0.50 บาท/กก.)',
            payment: 'โอนเงิน 10 วัน (Net 10) หลังตรวจคุณภาพ',
            qualityCheck: 'ชั่งน้ำหนัก -> ตรวจความชื้น -> ตรวจสิ่งปนเปื้อน'
        },
        notes: 'โรงงานขนาดใหญ่ที่สุดในอีสาน ความจุ 500 ตัน/วัน รองรับชาวสวนจำนวนมาก',
        verifiedDate: '2025-03-01'
    },
    {
        id: 'factory-5',
        name: 'โรงงานอาหารสัตว์ กรีนฟีด อีสาน',
        region: 'northeast',
        province: 'อุบลราชธานี',
        address: '77 หมู่ 5 ต.ขามยาย อ.วารินชำราบ จ.อุบลราชธานี 34190',
        phone: '045-888-999',
        mobile: '082-333-4444',
        line: '@greenfeedishan',
        email: 'purchase@greenfeed.co.th',
        website: 'https://greenfeed.co.th',
        type: 'processed',
        mainCrops: ['ข้าวโพด', 'ถั่วเหลือง', 'ข้าวสาลี'],
        allCrops: ['ข้าวโพด (เมล็ด/คาบ)', 'ถั่วเหลือง (เมล็ด/ซาก)', 'ข้าวสาลี (ฟาง)', 'ข้าวบาร์เลย์'],
        conditions: [
            'เมล็ดข้าวโพด: ความชื้น 14% ขึ้นไป ได้ราคาเต็ม',
            'ถั่วเหลือง: ไม่黴 ไม่เน่า',
            'ขั้นต่ำ 5 ตัน/รถ'
        ],
        logistics: {
            transport: 'เกษตรกรส่งเอง มีชั่งน้ำหนักอัตโนมัติ 24 ชม.',
            payment: 'โอนเงิน 5 วัน (Net 5) - รวดเร็วที่สุดในภูมิภาค',
            qualityCheck: 'ระบบอัตโนมัติ ตรวจความชื้น น้ำหนักคุณภาพ'
        },
        notes: 'เป็นโรงงานอาหารสัตว์ระดับโลก มาตรฐาน GMP+ HACCP',
        verifiedDate: '2025-02-28'
    },
    {
        id: 'factory-6',
        name: 'กลุ่มเกษตรกรโคกกระบือ อินทรีย์',
        region: 'northeast',
        province: 'สุรินทร์',
        address: '12 หมู่ 8 ต.โคกกระบือ อ.ปราสาท จ.สุรินทร์ 32120',
        phone: '044-777-888',
        mobile: '081-999-0000',
        line: '@kokkabooorganic',
        email: 'kokkaboo@organic.coop',
        website: '',
        type: 'raw',
        mainCrops: ['ข้าวอินทรีย์', 'ผักชนิดต่างๆ', 'สมุนไพร'],
        allCrops: ['ข้าวอินทรีย์ (เปลือก/ฟาง)', 'ผัก (ราก/ใบ/ซาก)', 'สมุนไพร (กิ่ง/ใบ/ราก)', 'ปุ๋ยหมัก'],
        conditions: [
            'ต้องมีการรับรองอินทรีย์ (Organic Thailand / ACT)',
            'แยกเก็บตามชนิดพืช',
            'รับเฉพาะวันจันทร์-ศุกร์'
        ],
        logistics: {
            transport: 'มีรถรับที่จุดรวมแต่ละตำบล',
            payment: 'จ่ายเงินสดทันที/โอนภายใน 3 วัน',
            qualityCheck: 'ตรวจสารเคมีคงเหลือทุกлот'
        },
        notes: 'กลุ่มเกษตรกรร่วมกัน สร้างมูลค่าเพิ่มจากการเกษตรอินทรีย์',
        verifiedDate: '2025-01-25'
    },

    // Central
    {
        id: 'factory-7',
        name: 'บริษัท ไทยไบโอแมสส์ พลัส จำกัด',
        region: 'central',
        province: 'อยุธยา',
        address: '999 หมู่ 12 ต.บ้านใหม่ อ.บางปะอิน จ.พระนครศรีอยุธยา 13160',
        phone: '035-222-111',
        mobile: '089-111-2233',
        line: '@thaibiomassplus',
        email: 'sales@thaibiomassplus.com',
        website: 'https://thaibiomassplus.com',
        type: 'processed',
        mainCrops: ['อ้อย', 'ข้าว', 'ข้าวโพด'],
        allCrops: ['อ้อย (ใบ/ยอด/ซาก)', 'ข้าว (ฟาง/เปลือก/ลำต้น)', 'ข้าวโพด (คาบ/ลำต้น/ใบ)', 'ถั่วเขียว (ซาก)'],
        conditions: [
            'อ้อย: ตัดสั้น 30-50 ซม. ความชื้น < 20%',
            'ข้าว: ฟางม้วน/ซุง รับได้ทุกแบบ',
            'มีระบบชั่งน้ำหนักอัตโนมัติ 24 ชม.'
        ],
        logistics: {
            transport: 'มีรถรับทุกจังหวัดภาคกลาง (ค่าขนส่งตามระยะทาง)',
            payment: 'โอนเงิน 7 วัน (Net 7) มีระบบออนไลน์เช็คสถานะ',
            qualityCheck: 'ห้องปฏิบัติการมาตรฐาน ISO 17025'
        },
        notes: 'ตั้งอยู่ในพื้นที่นิคมอุตสาหกรรม โลจิสติกส์สะดวก ใกล้ทางพิฆม มอเตอร์เวย์',
        verifiedDate: '2025-03-10'
    },
    {
        id: 'factory-8',
        name: 'โรงงานน้ำมันปาล์ม ศูนย์กลาง',
        region: 'central',
        province: 'ชัยนาท',
        address: '555 ต.โพธิ์ทอง อ.โพธิ์ทอง จ.ชัยนาท 17120',
        phone: '056-444-555',
        mobile: '086-777-8888',
        line: '@centralpalmoil',
        email: 'fruit@centralpalmoil.co.th',
        website: '',
        type: 'raw',
        mainCrops: ['มันปาล์ม (ผลสด FFB)'],
        allCrops: ['มันปาล์ม (ผลสด FFB)', 'มันปาล์ม (ลูกแบน/ลูกไม่สมบูรณ์)'],
        conditions: [
            'ผลสด FFB: ความสุกมาตรฐาน (ผลหลุด 5-10 ผล/ฝา)',
            'น้ำหนักขั้นต่ำ 2 ตัน/รถ',
            'ส่งภายใน 24 ชม. หลังเก็บเกี่ยว',
            'ไม่รับผลเน่า/ผลถูกแมลงกินมาก'
        ],
        logistics: {
            transport: 'มีรถรับทุกโพธิ์ทอง/สรรคบุรี/สิงห์บุรี',
            payment: 'โอนเงินวันทำการถัดไป (Next Day) - เร็วที่สุด',
            qualityCheck: 'ตรวจน้ำมัน (OCR) ความชื้น ความสกปรก'
        },
        notes: 'ราคาตามบอร์ดรายวันของสำนักงานอ้อยและน้ำมันปาล์ม มีแอปพลิเคชันเช็คราคา',
        verifiedDate: '2025-02-15'
    },
    {
        id: 'factory-9',
        name: 'บริษัท โกดังเย็น สายไหม จำกัด',
        region: 'central',
        province: 'สมุทรปราการ',
        address: '77/1 หมู่ 3 ต.บางพลีใหญ่ อ.บางพลี จ.สมุทรปราการ 10540',
        phone: '02-333-4444',
        mobile: '082-444-5555',
        line: '@coldstoragesilk',
        email: 'procurement@coldstoragesilk.com',
        website: 'https://coldstoragesilk.com',
        type: 'both',
        mainCrops: ['ผักผลไม้ส่งออก', 'ดอกไม้ตัด', 'สมุนไพร'],
        allCrops: ['มะม่วง น้ำโดเคาเวอร์รี่ ส้มโอ ลองกอง', 'กล้วยหอม ข้าวโพดหวาน แตงโม', 'ดอกไม้ตัด: ออร์คิด แอนทูเรียม', 'สมุนไพร: กระชาย ขิง มะขามเทศ'],
        conditions: [
            'ต้องผ่านมาตรฐาน GAP / GMP',
            'บรรจุภัณฑ์ตามระเบียบส่งออก',
            'มีใบรับรองวิศวกรรมพืช (Phytosanitary)'
        ],
        logistics: {
            transport: 'มีรถเย็น/รถปิด รับจังหวัดกรุงเทพและปริมณฑล',
            payment: 'ตามสัญญา (Net 30) หรือ LC สำหรับส่งออก',
            qualityCheck: 'QC ตามมาตรฐานส่งออก (MRL, Heavy Metal, Microbiology)'
        },
        notes: 'เน้นพืชผลคุณภาพสูงสำหรับตลาดส่งออก จีน יפן สหรัฐอเมริกา',
        verifiedDate: '2025-03-05'
    },

    // East
    {
        id: 'factory-10',
        name: 'บริษัท ทุเรียนอีสานตะวันออก จำกัด',
        region: 'east',
        province: 'จันทบุรี',
        address: '111 หมู่ 4 ต.ท่าใหม่ อ.เมือง จ.จันทบุรี 22000',
        phone: '039-555-666',
        mobile: '088-123-4567',
        line: '@eastdurian',
        email: 'durian@eastdurian.co.th',
        website: 'https://eastdurian.co.th',
        type: 'both',
        mainCrops: ['ทุเรียน', 'มังคุด', 'ลองกอง'],
        allCrops: ['ทุเรียน (เมล็ด/เนื้อ/เปลือก)', 'มังคุด (เนื้อ/เปลือก)', 'ลองกอง (เนื้อ/เปลือก)', 'รำบูตัน (เนื้อ/เปลือก)'],
        conditions: [
            'ทุเรียน: สุกตามเกณฑ์ (ก้านแห้ง ตีได้เสียงดัง)',
            'ไม่มีรอยช้ำ แตก ตกผล',
            'น้ำหนักขั้นต่ำ 2 กก./ผล',
            'รับทุกวันในฤดูกาล (มิ.ย.-ส.ค.)'
        ],
        logistics: {
            transport: 'มีรถเย็นรับทุกอำเภอจันทบุรี ระยอง ตราด',
            payment: 'จ่ายเงินสด/โอนทันทีหลังตรวจคุณภาพ (Same Day)',
            qualityCheck: 'ตรวจ Brix ความแข็งของเนื้อ รอยโรค'
        },
        notes: 'ผู้นำราคาทุเรียนในภูมิภาค มีตลาดนัดทุเรียนรายสัปดาห์',
        verifiedDate: '2025-03-12'
    },
    {
        id: 'factory-11',
        name: 'โรงงานยางพารา ระยอง',
        region: 'east',
        province: 'ระยอง',
        address: '222 ถ.สุขุมวิท ต.มาบข่า อ.никมพัฒนา จ.ระยอง 21180',
        phone: '038-777-888',
        mobile: '089-888-9999',
        line: '@rayongrubber',
        email: 'latex@rayongrubber.co.th',
        website: '',
        type: 'raw',
        mainCrops: ['ยางพารา (น้ำยาง/แผ่นยาง)'],
        allCrops: ['ยางพารา (น้ำยางสด RSS)', 'ยางพารา (แผ่นยางแห้ง)', 'ยางพารา (สกัดเครื่อง)'],
        conditions: [
            'น้ำยาง: DRC > 30% ความสะอาดสูง',
            'แผ่นยาง: RSS Grade 1-3',
            'ไม่มีสิ่งปนเปื้อน (ใบ ดิน หิน)'
        ],
        logistics: {
            transport: 'เกษตรกรส่งเอง มีชั่งน้ำหนักอัตโนมัติ',
            payment: 'โอนเงิน 3 วัน (Net 3) ตามราคาตลาดยางวันวัน (RSS3/TSR20)',
            qualityCheck: 'ตรวจ DRC ความสะอาด ความ粘稠'
        },
        notes: 'อัปเดตราคายางทุกวันผ่าน LINE OA และเว็บไซต์',
        verifiedDate: '2025-02-20'
    },

    // South
    {
        id: 'factory-12',
        name: 'บริษัท น้ำมันปาล์มใต้ จำกัด (มหาชน)',
        region: 'south',
        province: 'สุราษฎร์ธานี',
        address: '88 หมู่ 1 ต.พระแสง อ.พระแสง จ.สุราษฎร์ธานี 84190',
        phone: '077-222-333',
        mobile: '081-555-6677',
        line: '@southpalmoil',
        email: 'ffb@southpalmoil.plc',
        website: 'https://southpalmoil.plc',
        type: 'raw',
        mainCrops: ['มันปาล์ม (FFB)'],
        allCrops: ['มันปาล์ม (ผลสด FFB)', 'มันปาล์ม (ลูกแบน/เมล็ดไม่สมบูรณ์)'],
        conditions: [
            'FFB: ความสุกมาตรฐาน ผลหลุด 8-12 ผล/ฝา',
            'น้ำหนักขั้นต่ำ 3 ตัน/รถ',
            'ส่งภายใน 24 ชม. หลังเก็บ',
            'ไม่รับผลเน่า/ถูกแมลงกิน > 5%'
        ],
        logistics: {
            transport: 'มีรถรับครอบคลุม 14 จังหวัดภาคใต้',
            payment: 'โอนเงิน Next Day (วันทำการถัดไป)',
            qualityCheck: 'ตรวจ OCR (Oil Content Rate) ความชื้น ความสกปรก'
        },
        notes: 'โรงงานใหญ่สุดภาคใต้ ความจุ 500 ตัน/วัน มีแอป "PalmConnect" สำหรับชาวสวน',
        verifiedDate: '2025-03-15'
    },
    {
        id: 'factory-13',
        name: 'กลุ่มแปรรูปกาแฟชumphon Organic',
        region: 'south',
        province: 'ชุมพร',
        address: '45/2 ต.ท่าตะเภา อ.เมือง จ.ชุมพร 86000',
        phone: '077-555-666',
        mobile: '086-888-9900',
        line: '@chumphoncoffee',
        email: 'greenbean@chumphoncoffee.coop',
        website: '',
        type: 'both',
        mainCrops: ['กาแฟ (ร็อบสต้า/อราบิก้า)', 'ยางพารา', 'มันฝรั่ง'],
        allCrops: ['กาแฟ (ผลสด/เมล็ดแห้ง/เปลือก)', 'ยางพารา (น้ำยาง/แผ่น)', 'มันฝรั่ง (กลุ่ม/ซาก)', 'อ้อย (ซาก)'],
        conditions: [
            'กาแฟ: ผลสุก 100% (เก็บเลือก - selective picking)',
            'ความชื้นเมล็ดแห้ง 11-12%',
            'มีการรับรองอินทรีย์/UTZ/Rainforest Alliance'
        ],
        logistics: {
            transport: 'มีรถรับทุกเขตปลูกกาแฟชุมพร/ระนอง',
            payment: 'โอนเงิน 7 วัน (Net 7) ราคาพรีเมียม +15-20% จากตลาด',
            qualityCheck: 'Cupping Score ตรวจคุณภาพเมล็ด ขนาด ความชื้น'
        },
        notes: 'โคออปอินทรีย์ มีโปรแกรมสนับสนุนต้นกล้า ปุ๋ย อบรมการเกษตรทุเรียนคาเฟ่',
        verifiedDate: '2025-01-30'
    },
    {
        id: 'factory-14',
        name: 'โรงงานแปรรูปมันฝรั่ง หาดใหญ่',
        region: 'south',
        province: 'สงขลา',
        address: '333 หมู่ 6 ต.คอหงส์ อ.หาดใหญ่ จ.สงขลา 90110',
        phone: '074-444-555',
        mobile: '082-111-2233',
        line: '@hatyaipotato',
        email: 'potato@hatyaifood.com',
        website: 'https://hatyaifood.com',
        type: 'processed',
        mainCrops: ['มันฝรั่ง', 'มันเทศ', 'ข้าวโพดหวาน'],
        allCrops: ['มันฝรั่ง (กลุ่ม/ซาก/เปลือก)', 'มันเทศ (กลุ่ม/ซาก)', 'ข้าวโพดหวาน (ซาก/คาบ)', 'ถั่วเขียว (ซาก)'],
        conditions: [
            'มันฝรั่ง: ขนาด 40-80 มม. ไม่มีรอยฟกช้ำ',
            'ความชื้นซากไม่เกิน 70%',
            'รับทั้งฤดูปลูก (ธ.ค.-มี.ค.) และนอกฤดู'
        ],
        logistics: {
            transport: 'มีรถรับจังหวัดสงขลา ปัตตานี ยะลา นราธิวาส',
            payment: 'โอนเงิน 10 วัน (Net 10)',
            qualityCheck: 'ตรวจขนาด ความสมบูรณ์ แกลบน้ำตาล'
        },
        notes: 'ผลิตเฟรนชฟราย ชิปส์ สตาร์ช ส่งออกญี่ปุ่น เกาหลี',
        verifiedDate: '2025-02-10'
    }
];

// ========================================
// Utility Functions
// ========================================
const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

function createElement(html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstChild;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function animateCounter(element, target, duration = 2000) {
    const start = 0;
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        const current = Math.floor(start + (target - start) * eased);
        element.textContent = current.toLocaleString('th-TH');
        
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    
    requestAnimationFrame(update);
}

// ========================================
// Mobile Menu
// ========================================
function initMobileMenu() {
    const btn = $('.mobile-menu-btn');
    const menu = $('#mobile-menu');
    
    if (!btn || !menu) return;
    
    btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', !expanded);
        menu.classList.toggle('active');
    });
    
    // Close on link click
    $$('.mobile-nav-link', menu).forEach(link => {
        link.addEventListener('click', () => {
            btn.setAttribute('aria-expanded', 'false');
            menu.classList.remove('active');
        });
    });
    
    // Close on outside click
    document.addEventListener('click', (e) => {
        if (!btn.contains(e.target) && !menu.contains(e.target)) {
            btn.setAttribute('aria-expanded', 'false');
            menu.classList.remove('active');
        }
    });
}

// ========================================
// Active Navigation
// ========================================
function initActiveNav() {
    const currentPage = document.body.dataset.page || 
        (location.pathname.includes('region') ? 'factory' : 
         location.pathname.includes('factory-detail') ? 'factory' : 'home');
    
    $$('.nav-link, .mobile-nav-link').forEach(link => {
        if (link.dataset.page === currentPage) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// ========================================
// Hero Stats Counter
// ========================================
function initHeroStats() {
    const stats = $$('.stat-number[data-count]');
    if (!stats.length) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = parseInt(entry.target.dataset.count, 10);
                animateCounter(entry.target, target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    
    stats.forEach(stat => observer.observe(stat));
}

// ========================================
// Region Selection Page
// ========================================
function renderRegionCards() {
    const grid = $('#region-grid');
    if (!grid) return;
    
    const icons = {
        mountain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 17L12 7l4 10"/><path d="M12 7v10"/><path d="M3 17h18"/></svg>',
        rice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>',
        factory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 21h18"/><path d="M5 21V9l7-4 7 4v12"/><path d="M9 21v-6"/><path d="M15 15h.01"/></svg>',
        fruit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="18" cy="6" r="3"/><path d="M20.37 9.63a6 6 0 0 0-8.49-2.47M8 18a6 6 0 0 1 8.49-2.47"/></svg>',
        water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 6v6l4 2"/></svg>',
        palm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2v20"/><path d="M8 10h8"/><path d="M8 14h8"/><path d="M8 18h8"/><path d="M10 4h4"/><path d="M10 8h4"/></svg>'
    };
    
    grid.innerHTML = REGIONS.map(region => `
        <a href="factories.html?region=${region.id}" class="region-card" role="listitem">
            <div class="region-icon" aria-hidden="true">${icons[region.icon] || icons.mountain}</div>
            <h3>${region.name}</h3>
            <p>${region.description}</p>
            <span class="region-count">${region.factoryCount} โรงงาน</span>
        </a>
    `).join('');
}

// Province Lookup Modal
function initProvinceLookup() {
    const modal = $('#province-modal');
    const trigger = $('#province-lookup');
    const closeBtn = $('.modal-close', modal);
    const searchInput = $('#province-search');
    const list = $('#province-list');
    
    if (!modal || !trigger) return;
    
    // Render provinces
    const allProvinces = REGIONS.flatMap(r => r.provinces.map(p => ({ province: p, region: r.id, regionName: r.name })));
    list.innerHTML = allProvinces.map(p => `
        <button type="button" class="province-item" data-region="${p.region}" data-province="${p.province}" role="option">
            ${p.province} <span style="color:var(--color-gray-500);font-size:var(--font-size-xs);">(${p.regionName})</span>
        </button>
    `).join('');
    
    // Open modal
    trigger.addEventListener('click', (e) => {
        e.preventDefault();
        modal.showModal();
        searchInput.focus();
    });
    
    // Close modal
    const closeModal = () => modal.close();
    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.open) closeModal();
    });
    
    // Search filter
    searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLowerCase();
        $$('.province-item', list).forEach(btn => {
            const province = btn.dataset.province.toLowerCase();
            btn.style.display = province.includes(query) ? 'block' : 'none';
        });
    });
    
    // Select province
    list.addEventListener('click', (e) => {
        const btn = e.target.closest('.province-item');
        if (btn) {
            const regionId = btn.dataset.region;
            closeModal();
            window.location.href = `factories.html?region=${regionId}`;
        }
    });
}

// ========================================
// Factories Page
// ========================================
let currentRegion = null;
let filteredFactories = [];

function getRegionFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('region');
}

function renderRegionHeader() {
    const badge = $('#region-badge');
    const name = $('#region-name');
    const desc = $('#region-desc');
    const breadcrumbRegion = $('#breadcrumb-region');
    
    if (!currentRegion) return;
    
    badge.textContent = currentRegion.name;
    name.textContent = currentRegion.name;
    desc.textContent = currentRegion.description;
    
    if (breadcrumbRegion) {
        breadcrumbRegion.textContent = currentRegion.name;
        breadcrumbRegion.href = `region.html`;
    }
}

function populateCropFilter() {
    const select = $('#crop-filter');
    if (!select) return;
    
    // Get unique crops from current region factories
    const crops = new Set();
    filteredFactories.forEach(f => {
        f.allCrops.forEach(c => crops.add(c));
    });
    
    const sortedCrops = Array.from(crops).sort((a, b) => a.localeCompare(b, 'th'));
    
    sortedCrops.forEach(crop => {
        const option = document.createElement('option');
        option.value = crop;
        option.textContent = crop;
        select.appendChild(option);
    });
}

function filterFactories() {
    const cropFilter = $('#crop-filter')?.value || '';
    const processFilter = $('#process-filter')?.value || '';
    const sortFilter = $('#sort-filter')?.value || 'name';
    
    let result = [...filteredFactories];
    
    // Crop filter
    if (cropFilter) {
        result = result.filter(f => f.allCrops.includes(cropFilter));
    }
    
    // Process filter
    if (processFilter) {
        if (processFilter === 'both') {
            result = result.filter(f => f.type === 'both');
        } else {
            result = result.filter(f => f.type === processFilter);
        }
    }
    
    // Sort
    result.sort((a, b) => {
        switch (sortFilter) {
            case 'province':
                return a.province.localeCompare(b.province, 'th');
            case 'crop':
                return a.mainCrops[0].localeCompare(b.mainCrops[0], 'th');
            default:
                return a.name.localeCompare(b.name, 'th');
        }
    });
    
    return result;
}

function renderFactories() {
    const grid = $('#factories-grid');
    const noResults = $('#no-results');
    const countEl = $('#factory-count');
    
    if (!grid) return;
    
    const factories = filterFactories();
    countEl.textContent = factories.length;
    
    if (factories.length === 0) {
        grid.innerHTML = '';
        noResults.hidden = false;
        return;
    }
    
    noResults.hidden = true;
    
    grid.innerHTML = factories.map(factory => `
        <article class="factory-card" role="listitem">
            <header class="factory-card-header">
                <div class="factory-type-badges">
                    ${factory.type === 'both' ? 
                        '<span class="type-badge both">แปรรูป + ดิบ</span>' :
                        factory.type === 'processed' ?
                        '<span class="type-badge processed">แปรรูปแล้ว</span>' :
                        '<span class="type-badge raw">ไม่แปรรูป (ดิบ)</span>'}
                </div>
                <span class="factory-verified" aria-label="ข้อมูลยืนยันแล้ว">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                    ยืนยัน
                </span>
            </header>
            <div class="factory-card-body">
                <h3 class="factory-name">${factory.name}</h3>
                <p class="factory-location">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/></svg>
                    ${factory.province}
                </p>
                <div class="factory-crops" role="list" aria-label="พืชผลที่รับซื้อ">
                    ${factory.mainCrops.map(crop => `<span class="crop-tag" role="listitem">${crop}</span>`).join('')}
                    ${factory.allCrops.length > factory.mainCrops.length ? `<span class="crop-tag" style="background:var(--color-gray-200);">+${factory.allCrops.length - factory.mainCrops.length} ชนิดอื่น</span>` : ''}
                </div>
            </div>
            <footer class="factory-card-footer">
                <a href="factory-detail.html?id=${factory.id}" class="btn btn-primary btn-view-detail btn-sm">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    ดูรายละเอียด
                </a>
            </footer>
        </article>
    `).join('');
}

function initFactoriesPage() {
    const regionId = getRegionFromURL();
    
    if (!regionId) {
        window.location.href = 'region.html';
        return;
    }
    
    currentRegion = REGIONS.find(r => r.id === regionId);
    if (!currentRegion) {
        window.location.href = 'region.html';
        return;
    }
    
    filteredFactories = FACTORIES.filter(f => f.region === regionId);
    
    renderRegionHeader();
    populateCropFilter();
    renderFactories();
    
    // Event listeners for filters
    $$('#crop-filter, #process-filter, #sort-filter').forEach(el => {
        el.addEventListener('change', renderFactories);
    });
    
    // Clear filters
    const clearBtn = $('#clear-filters');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            $('#crop-filter').value = '';
            $('#process-filter').value = '';
            $('#sort-filter').value = 'name';
            renderFactories();
        });
    }
    
    // Breadcrumb factory link (update on factory detail page)
    const breadcrumbFactory = $('#breadcrumb-factory');
    if (breadcrumbFactory) {
        breadcrumbFactory.textContent = 'โรงงาน';
    }
}

// ========================================
// Factory Detail Page
// ========================================
function getFactoryIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

function renderFactoryDetail() {
    const factoryId = getFactoryIdFromURL();
    const factory = FACTORIES.find(f => f.id === factoryId);
    
    if (!factory) {
        window.location.href = 'region.html';
        return;
    }
    
    // Update title
    document.title = `${factory.name} - GreenConnect`;
    $('#factory-detail-title').textContent = `${factory.name} - GreenConnect`;
    
    // Breadcrumbs
    const breadcrumbRegion = $('#breadcrumb-region');
    const breadcrumbFactory = $('#breadcrumb-factory');
    const region = REGIONS.find(r => r.id === factory.region);
    
    if (breadcrumbRegion && region) {
        breadcrumbRegion.textContent = region.name;
        breadcrumbRegion.href = `factories.html?region=${factory.region}`;
    }
    if (breadcrumbFactory) {
        breadcrumbFactory.textContent = factory.name;
    }
    
    // Badges
    const badgesContainer = $('#factory-badges');
    badgesContainer.innerHTML = `
        ${factory.type === 'both' ? '<span class="type-badge both">แปรรูป + ดิบ</span>' : 
          factory.type === 'processed' ? '<span class="type-badge processed">แปรรูปแล้ว</span>' :
          '<span class="type-badge raw">ไม่แปรรูป (ดิบ)</span>'}
        <span class="type-badge" style="background:var(--color-primary-100);color:var(--color-primary-dark);">จังหวัด ${factory.province}</span>
    `;
    
    // Title & Location
    $('#factory-name').textContent = factory.name;
    $('#factory-location').innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/></svg>
        ${factory.address}
    `;
    
    // Contact Grid
    const contactGrid = $('#contact-grid');
    contactGrid.innerHTML = `
        <div class="contact-item">
            <div class="contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg></div>
            <div class="contact-info">
                <div class="contact-label">โทรศัพท์</div>
                <div class="contact-value"><a href="tel:${factory.phone.replace(/\D/g, '')}">${factory.phone}</a></div>
            </div>
        </div>
        <div class="contact-item">
            <div class="contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg></div>
            <div class="contact-info">
                <div class="contact-label">มือถือ</div>
                <div class="contact-value"><a href="tel:${factory.mobile.replace(/\D/g, '')}">${factory.mobile}</a></div>
            </div>
        </div>
        <div class="contact-item">
            <div class="contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A12 12 0 0 0 12 0C5.37 0 .05 5.32.06 11.95a12 12 0 0 0 6.62 10.77.79.79 0 0 0 1.06-.04l3.39-1.19a.78.78 0 0 1 .94 0l2.32 1.85c3.11-.85 5.45-3.57 6.32-6.84a.78.78 0 0 0-.06-1.07l-3.81-3.81a.79.79 0 0 0-1.06-.04zm-4.76 9.12a7.86 7.86 0 0 1-1.8-.37.63.63 0 0 1 0-.87c.58-.18 1.16-.37 1.76-.56a.61.61 0 0 1 .77.66 6.54 6.54 0 0 0-.15 1.43.61.61 0 0 1-.77.65 7.32 7.32 0 0 1-2.73-.75.61.61 0 0 1-.37-.88zm-2.47-5.47c-.42 0-.78-.12-1.1-.34a.62.62 0 0 1-.09-.86c.59-.39 1.26-.65 2-.78a.61.61 0 0 1 .77.72c-.18.38-.38.74-.6 1.1a.61.61 0 0 1-.98-.04z"/></svg></div>
            <div class="contact-info">
                <div class="contact-label">LINE Official</div>
                <div class="contact-value"><a href="https://line.me/R/ti/p/${factory.line.replace('@', '')}" target="_blank" rel="noopener">${factory.line}</a></div>
            </div>
        </div>
        <div class="contact-item">
            <div class="contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></div>
            <div class="contact-info">
                <div class="contact-label">อีเมล</div>
                <div class="contact-value"><a href="mailto:${factory.email}">${factory.email}</a></div>
            </div>
        </div>
        ${factory.website ? `
        <div class="contact-item">
            <div class="contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></div>
            <div class="contact-info">
                <div class="contact-label">เว็บไซต์</div>
                <div class="contact-value"><a href="${factory.website}" target="_blank" rel="noopener">${factory.website.replace('https://', '')}</a></div>
            </div>
        </div>
        ` : ''}
    `;
    
    // Products
    const productsList = $('#products-list');
    productsList.innerHTML = factory.allCrops.map((crop, i) => 
        `<span class="product-item ${i < factory.mainCrops.length ? 'product-main' : ''}">${crop}</span>`
    ).join('');
    
    // Conditions
    const conditionsList = $('#conditions-list');
    conditionsList.innerHTML = factory.conditions.map(condition => `
        <li>
            <div class="condition-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg></div>
            <p class="condition-text">${condition}</p>
        </li>
    `).join('');
    
    // Logistics
    const logisticsGrid = $('#logistics-grid');
    logisticsGrid.innerHTML = `
        <div class="logistics-item">
            <span class="logistics-label">ขนส่ง</span>
            <span class="logistics-value">${factory.logistics.transport}</span>
        </div>
        <div class="logistics-item">
            <span class="logistics-label">ชำระเงิน</span>
            <span class="logistics-value">${factory.logistics.payment}</span>
        </div>
        <div class="logistics-item">
            <span class="logistics-label">ตรวจคุณภาพ</span>
            <span class="logistics-value">${factory.logistics.qualityCheck}</span>
        </div>
    `;
    
    // Notes
    $('#factory-notes').textContent = factory.notes;
    
    // Quick Contacts Sidebar
    const quickContacts = $('#quick-contacts');
    quickContacts.innerHTML = `
        <button type="button" class="quick-contact-btn" id="sidebar-call" aria-label="โทรหาโรงงาน">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            โทร: ${factory.phone}
        </button>
        <button type="button" class="quick-contact-btn line" id="sidebar-line" aria-label="เพิ่ม LINE Official">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A12 12 0 0 0 12 0C5.37 0 .05 5.32.06 11.95a12 12 0 0 0 6.62 10.77.79.79 0 0 0 1.06-.04l3.39-1.19a.78.78 0 0 1 .94 0l2.32 1.85c3.11-.85 5.45-3.57 6.32-6.84a.78.78 0 0 0-.06-1.07l-3.81-3.81a.79.79 0 0 0-1.06-.04zm-4.76 9.12a7.86 7.86 0 0 1-1.8-.37.63.63 0 0 1 0-.87c.58-.18 1.16-.37 1.76-.56a.61.61 0 0 1 .77.66 6.54 6.54 0 0 0-.15 1.43.61.61 0 0 1-.77.65 7.32 7.32 0 0 1-2.73-.75.61.61 0 0 1-.37-.88zm-2.47-5.47c-.42 0-.78-.12-1.1-.34a.62.62 0 0 1-.09-.86c.59-.39 1.26-.65 2-.78a.61.61 0 0 1 .77.72c-.18.38-.38.74-.6 1.1a.61.61 0 0 1-.98-.04z"/></svg>
            LINE: ${factory.line}
        </button>
        <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(factory.address)}" target="_blank" rel="noopener" class="quick-contact-btn secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/></svg>
            เปิดใน Google Maps
        </a>
    `;
    
    // Info List Sidebar
    const infoList = $('#info-list');
    infoList.innerHTML = `
        <dt>ประเภท</dt><dd>${factory.type === 'both' ? 'รับทั้งแปรรูปและดิบ' : factory.type === 'processed' ? 'รับเฉพาะแปรรูปแล้ว' : 'รับเฉพาะไม่แปรรูป (ดิบ)'}</dd>
        <dt>จังหวัด</dt><dd>${factory.province}</dd>
        <dt>พืชหลัก</dt><dd>${factory.mainCrops.join(', ')}</dd>
        <dt>จำนวนพืชที่รับ</dt><dd>${factory.allCrops.length} ชนิด</dd>
    `;
    
    // Verified Date
    $('#verified-date').textContent = formatDate(factory.verifiedDate);
    
    // Action Buttons
    $('#call-btn').addEventListener('click', () => {
        window.location.href = `tel:${factory.phone.replace(/\D/g, '')}`;
    });
    
    $('#line-btn').addEventListener('click', () => {
        window.open(`https://line.me/R/ti/p/${factory.line.replace('@', '')}`, '_blank', 'noopener');
    });
    
    // Sidebar buttons
    $('#sidebar-call').addEventListener('click', () => {
        window.location.href = `tel:${factory.phone.replace(/\D/g, '')}`;
    });
    
    $('#sidebar-line').addEventListener('click', () => {
        window.open(`https://line.me/R/ti/p/${factory.line.replace('@', '')}`, '_blank', 'noopener');
    });
}

function initFactoryDetailPage() {
    const factoryId = getFactoryIdFromURL();
    
    if (!factoryId) {
        window.location.href = 'region.html';
        return;
    }
    
    const factory = FACTORIES.find(f => f.id === factoryId);
    
    if (!factory) {
        window.location.href = 'region.html';
        return;
    }
    
    renderFactoryDetail();
}

// ========================================
// Smooth Scroll for Anchor Links
// ========================================
function initSmoothScroll() {
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;
        
        const href = link.getAttribute('href');
        if (href === '#') return;
        
        const target = document.querySelector(href);
        if (target) {
            e.preventDefault();
            const headerHeight = $('.header')?.offsetHeight || 0;
            const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - headerHeight;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
            
            // Focus for accessibility
            target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: true });
        }
    });
}

// ========================================
// Initialize on DOM Ready
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initActiveNav();
    initHeroStats();
    initSmoothScroll();
    
    // Page-specific initialization
    if (document.getElementById('region-grid')) {
        renderRegionCards();
        initProvinceLookup();
    }
    
    if (document.getElementById('factories-grid')) {
        initFactoriesPage();
    }
    
    if (document.getElementById('factory-main')) {
        initFactoryDetailPage();
    }
});

// ========================================
// Export for testing (if needed)
// ========================================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        REGIONS,
        FACTORIES,
        PROVINCE_TO_REGION
    };
}