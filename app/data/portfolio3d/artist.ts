import type { PortfolioTopic } from './types'

// "3D artist portfolio": modelers, character and environment artists, game
// artists, Blender users, often looking for their next job. Their own .glb
// models stand on pedestals in the room; the Open to work block says they're
// free to hire.
export const ARTIST_TOPIC: PortfolioTopic = {
  id: 'artist',
  path: { en: '3d-artist', vi: 'hoa-si-3d' },
  demo: 'designer',
  templates: ['creator', 'personal-neon', 'personal-resume'],
  updated: '2026-12-09',
  readMinutes: 7,
  en: {
    seoTitle: '3D Artist Portfolio With Your Own Models | Perlink',
    description: 'A 3D artist portfolio where your own .glb models stand in a room visitors walk around: what art leads check, what to show, web file sizes, Open to work.',
    eyebrow: '3D artist portfolio',
    title: 'A 3D artist portfolio where your models stand in the room',
    intro: 'Renders show a model from the angles you chose. A 3D artist portfolio on Perlink also lets people walk around it: upload your .glb, and it stands on a pedestal in your own 3D room, turning slowly while visitors orbit it. Next to it, a clean page holds your breakdowns, your links and an Open to work card that tells studios you are free to hire.',
    demoTitle: 'A portfolio room, live',
    demoText: 'Drag to look around and scroll or pinch to zoom. In your own room, your uploaded models stand on pedestals and turn slowly, and the frames hold your renders.',
    sections: [
      {
        title: 'What art leads and studios check',
        paragraphs: [
          'An art lead going through applications spends a minute or two on each portfolio. They look at the first few pieces, and only keep going if those are strong. What they are trying to find out is whether you can make assets their team could ship.',
        ],
        bullets: [
          'Finished pieces first: lit, textured and presented, not work in progress',
          'Breakdowns: wireframe, UV layout and texture maps next to the beauty render',
          'Clean topology that would deform or bake well, with sensible polycounts for the target',
          'Turntables, so they can judge the silhouette and the back of the model too',
          'A clear specialism: characters, environments, props, hard surface or stylised',
          'Your part, on anything made with a team',
        ],
      },
      {
        title: 'Which pieces to show',
        paragraphs: [
          'Four to eight strong pieces beat twenty average ones; a weak piece pulls the rest down. Choose work that matches the job you want: a studio hiring environment artists wants environments, modular kits and set dressing, not your best character.',
          'Put your strongest piece first and your second strongest last. If you are switching specialism or applying to a different kind of studio (games, film, product visualisation), make a version of the portfolio for that audience rather than one page that tries to please everyone.',
        ],
      },
      {
        title: 'Getting a model ready for the web',
        paragraphs: [
          'A model that runs smoothly in a browser is lighter than the one in your production file. Perlink takes a .glb file of up to 15 MB, compressed with Draco or meshopt or not at all. A few habits keep it loading fast, including on phones:',
        ],
        bullets: [
          'Export a game-ready version: the low-poly mesh with baked normals, not the sculpt',
          'Keep textures at 2K or below; 4K maps are rarely visible at room size',
          'Turn on Draco or meshopt compression in the glTF export (Blender has Draco built in)',
          'Apply transforms and check the model faces forward before exporting',
          'Open the exported file once in a glTF viewer to make sure materials came through',
        ],
      },
      {
        title: 'Why a 3D room as well as a page',
        paragraphs: [
          'Images and videos of your work belong on the page, where they load quickly and are easy to scan. The room adds what a picture can’t: your model standing in a space, turning slowly on its pedestal while the visitor orbits round it and zooms in. Free accounts can show one model of their own, Starter five, Plus and Max up to 50.',
          'Phones with little memory see a picture of the model on the pedestal instead of the full model, so the room stays smooth for every visitor. The page stays one tap away, and you choose whether people land on the page or in the room first.',
        ],
      },
      {
        title: 'Tell studios you are open to work',
        paragraphs: [
          'The Open to work block puts what a recruiter needs in one card: the role you want, where you are, whether you want remote, onsite or hybrid work, the date you are available from, a link to your CV and a contact button. It shows on the page and inside the 3D room, so nobody has to hunt for it.',
          'When you take a job, hide the block in the editor; the rest of the portfolio stays as it is.',
        ],
      },
      {
        title: 'Mistakes that cost 3D artists interviews',
        paragraphs: [
          'Most of them are quick to fix.',
        ],
        bullets: [
          'Only beauty renders, with no wireframe or texture sheets to prove the work underneath',
          'Tutorial pieces or fan art that look like everyone else’s, as the first thing people see',
          'Huge images and models that take ages to open on a phone',
          'No contact details, or a CV link that asks for permission to view',
          'Old student work mixed in with recent pieces of a much higher standard',
          'Nothing that says whether you are available, or for what kind of role',
        ],
      },
    ],
    table: {
      title: 'An ArtStation-style gallery or a Perlink portfolio',
      columns: ['', 'Gallery of renders', 'Perlink'],
      rows: [
        ['Your own address', 'A profile on someone else’s site', 'perlink.to/yourname, or your own domain on Plus'],
        ['Models people can walk around', 'Usually images and videos', 'Your .glb on a pedestal in your room'],
        ['Open to work details', 'A line in the bio', 'A card with role, location, date, CV and contact'],
        ['Contact, CV and other links', 'Scattered across profiles', 'All on one page'],
        ['Best used for', 'Being discovered in a community', 'The link you send with an application'],
      ],
    },
    stepsTitle: 'Make your 3D artist portfolio in six steps',
    steps: [
      { title: 'Start from a template', text: 'Pick Creator & artist or the dark Neon template for a bold page, or Online CV for a clean one.' },
      { title: 'Choose four to eight pieces', text: 'Your best work for the job you want, strongest first.' },
      { title: 'Add the breakdowns', text: 'For each piece: the render, wireframe, texture sheets, polycount and the software you used.' },
      { title: 'Put your model in the room', text: 'Add a pedestal and upload a .glb of up to 15 MB; Draco or meshopt compression keeps it light.' },
      { title: 'Add the Open to work block', text: 'Role, location, remote or onsite, available from, a link to your CV and a contact button.' },
      { title: 'Send the link', text: 'Put perlink.to/yourname in applications, your CV and your social profiles.' },
    ],
    faq: [
      { q: 'Which file formats can I upload?', a: 'glTF binary (.glb) files of up to 15 MB. Draco and meshopt compression are supported. From Blender, Maya or 3ds Max, export to .glb first.' },
      { q: 'How many models can I put in my room?', a: 'One on the free plan, five on Starter, and up to 50 on Plus and Max.' },
      { q: 'What do visitors on phones see?', a: 'Most phones show the model itself. Phones with little memory show a picture of it on the pedestal, so the room stays smooth.' },
      { q: 'Can I still show renders, videos and breakdowns?', a: 'Yes. Add images to the page’s photo album and the room’s picture frames, and videos from YouTube, Vimeo or TikTok to the page.' },
      { q: 'Can I say I am looking for work?', a: 'Yes. The Open to work block shows the role you want, your location, remote, onsite or hybrid, when you can start, your CV and a contact button, on the page and in the room.' },
      { q: 'Is it free?', a: 'Yes. One site with the page, the 3D room, one model of your own and 30 days of analytics is free with no time limit. Starter is $6 a month for more sites, five models and Pro themes.' },
      { q: 'Can I use my own domain?', a: 'Yes, on the Plus plan ($20 a month, up to 3 domains) or Max. Your perlink.to address keeps working too.' },
    ],
    ctaTitle: 'Put your best model on a pedestal',
    ctaText: 'Claim your address, upload your .glb and tell studios you are open to work.',
  },
  vi: {
    seoTitle: 'Portfolio 3D artist, trưng mô hình của bạn | Perlink',
    description: 'Portfolio cho họa sĩ 3D: mô hình .glb của bạn đứng trong căn phòng khách đi vòng quanh được. Art lead xem gì, nên chọn tác phẩm nào, dung lượng, Open to work.',
    eyebrow: 'Portfolio cho họa sĩ 3D',
    title: 'Portfolio cho họa sĩ 3D, mô hình của bạn đứng ngay trong phòng',
    intro: 'Ảnh render chỉ cho thấy mô hình từ những góc bạn đã chọn. Với Perlink, người xem còn đi vòng quanh được nó: tải file .glb lên, mô hình đứng trên bục trong căn phòng 3D của riêng bạn, xoay chầm chậm trong lúc khách xoay quanh ngắm. Bên cạnh là một trang gọn gàng chứa breakdown, các liên kết và thẻ Open to work để studio biết bạn đang tìm việc.',
    demoTitle: 'Một căn phòng portfolio, xem trực tiếp',
    demoText: 'Kéo để nhìn quanh, cuộn hoặc chụm hai ngón để phóng to. Trong phòng của bạn, các mô hình bạn tải lên đứng trên bục và xoay chậm, còn khung tranh treo ảnh render.',
    sections: [
      {
        title: 'Art lead và studio xem gì',
        paragraphs: [
          'Art lead lọc hồ sơ thường chỉ dành một hai phút cho mỗi portfolio. Họ xem vài tác phẩm đầu, đủ mạnh thì mới xem tiếp. Điều họ muốn biết là bạn có làm ra được asset mà đội của họ dùng được ngay hay không.',
        ],
        bullets: [
          'Tác phẩm hoàn chỉnh lên đầu: có ánh sáng, texture, trình bày chỉn chu, không phải bản đang làm dở',
          'Breakdown: wireframe, UV và texture map đặt cạnh ảnh render đẹp',
          'Topology sạch, deform và bake tốt, polycount hợp với mục đích',
          'Turntable, để họ xem được dáng tổng thể và cả mặt sau mô hình',
          'Chuyên môn rõ ràng: nhân vật, môi trường, prop, hard surface hay stylized',
          'Phần việc của bạn, với những gì làm cùng nhóm',
        ],
      },
      {
        title: 'Nên chọn tác phẩm nào',
        paragraphs: [
          'Bốn đến tám tác phẩm mạnh tốt hơn hai mươi tác phẩm trung bình; một bài yếu kéo cả portfolio xuống. Chọn tác phẩm hợp với vị trí bạn nhắm tới: studio tuyển environment artist muốn thấy môi trường, bộ modular và set dressing, không phải nhân vật đẹp nhất của bạn.',
          'Đặt tác phẩm mạnh nhất lên đầu, tác phẩm mạnh thứ hai ở cuối. Nếu bạn đang chuyển hướng chuyên môn hoặc ứng tuyển kiểu studio khác (game, phim, diễn họa sản phẩm), hãy làm riêng một bản portfolio cho nhóm người xem đó thay vì một trang cố chiều lòng tất cả.',
        ],
      },
      {
        title: 'Chuẩn bị mô hình cho web',
        paragraphs: [
          'Mô hình chạy mượt trên trình duyệt nhẹ hơn nhiều so với file sản xuất. Perlink nhận file .glb tối đa 15 MB, nén Draco, meshopt hoặc không nén đều được. Vài thói quen giúp mô hình tải nhanh, kể cả trên điện thoại:',
        ],
        bullets: [
          'Xuất bản game-ready: lưới low-poly có normal đã bake, không phải bản sculpt',
          'Giữ texture từ 2K trở xuống; ở kích thước trong phòng hiếm khi thấy được khác biệt của 4K',
          'Bật nén Draco hoặc meshopt khi xuất glTF (Blender có sẵn Draco)',
          'Apply transform và kiểm tra mô hình quay mặt về phía trước trước khi xuất',
          'Mở thử file đã xuất trong một trình xem glTF để chắc vật liệu còn nguyên',
        ],
      },
      {
        title: 'Vì sao nên có thêm phòng 3D bên cạnh trang',
        paragraphs: [
          'Ảnh và video tác phẩm nên nằm trên trang, nơi chúng tải nhanh và dễ lướt. Căn phòng thêm điều mà ảnh không làm được: mô hình của bạn đứng trong một không gian, xoay chậm trên bục, khách xoay quanh và phóng to tùy ý. Tài khoản miễn phí trưng được một mô hình của riêng bạn, gói Starter năm mô hình, Plus và Max tới 50 mô hình.',
          'Điện thoại ít bộ nhớ sẽ thấy ảnh của mô hình trên bục thay cho mô hình đầy đủ, để căn phòng vẫn mượt với mọi người xem. Trang luôn chỉ cách một lần chạm, và bạn chọn khách vào trang hay vào phòng trước.',
        ],
      },
      {
        title: 'Cho studio biết bạn đang tìm việc',
        paragraphs: [
          'Khối Open to work gom đủ thông tin nhà tuyển dụng cần vào một thẻ: vị trí bạn muốn, nơi bạn ở, muốn làm từ xa, tại văn phòng hay kết hợp, ngày bạn có thể bắt đầu, link CV và nút liên hệ. Thẻ hiện cả trên trang lẫn trong phòng 3D, không ai phải đi tìm.',
          'Khi đã nhận việc, chỉ cần ẩn khối này trong trình chỉnh sửa; phần còn lại của portfolio giữ nguyên.',
        ],
      },
      {
        title: 'Những lỗi khiến họa sĩ 3D lỡ buổi phỏng vấn',
        paragraphs: [
          'Phần lớn sửa rất nhanh.',
        ],
        bullets: [
          'Chỉ có ảnh render đẹp, không có wireframe hay texture để chứng minh phần việc bên dưới',
          'Bài theo tutorial hoặc fan art giống của bao người khác, lại đặt ngay đầu tiên',
          'Ảnh và mô hình quá nặng, mở trên điện thoại mãi không xong',
          'Không có thông tin liên hệ, hoặc link CV bắt xin quyền mới xem được',
          'Bài thời sinh viên trộn lẫn với tác phẩm gần đây ở trình độ cao hơn hẳn',
          'Không có dòng nào cho biết bạn có đang tìm việc, và tìm vị trí gì',
        ],
      },
    ],
    table: {
      title: 'Thư viện render kiểu ArtStation hay portfolio Perlink',
      columns: ['', 'Thư viện ảnh render', 'Perlink'],
      rows: [
        ['Địa chỉ riêng', 'Một hồ sơ trên trang của người khác', 'perlink.to/tên-bạn, hoặc tên miền riêng với gói Plus'],
        ['Mô hình đi vòng quanh được', 'Thường chỉ ảnh và video', 'File .glb của bạn trên bục trong phòng'],
        ['Thông tin tìm việc', 'Một dòng trong phần giới thiệu', 'Một thẻ có vị trí, nơi ở, ngày bắt đầu, CV và liên hệ'],
        ['Liên hệ, CV và các liên kết khác', 'Rải rác ở nhiều nơi', 'Gom trên một trang'],
        ['Hợp nhất để', 'Được cộng đồng phát hiện', 'Gửi kèm khi ứng tuyển'],
      ],
    },
    stepsTitle: 'Làm portfolio họa sĩ 3D trong sáu bước',
    steps: [
      { title: 'Bắt đầu từ một mẫu', text: 'Chọn mẫu Creator & artist hoặc mẫu Neon nền tối cho trang nổi bật, hoặc mẫu Online CV cho trang gọn gàng.' },
      { title: 'Chọn bốn đến tám tác phẩm', text: 'Những bài tốt nhất cho vị trí bạn muốn, bài mạnh nhất lên đầu.' },
      { title: 'Thêm breakdown', text: 'Mỗi tác phẩm: ảnh render, wireframe, texture, polycount và phần mềm đã dùng.' },
      { title: 'Đưa mô hình vào phòng', text: 'Thêm một chiếc bục rồi tải lên file .glb tối đa 15 MB; nén Draco hoặc meshopt cho nhẹ.' },
      { title: 'Thêm khối Open to work', text: 'Vị trí, nơi ở, làm từ xa hay tại chỗ, ngày bắt đầu, link CV và nút liên hệ.' },
      { title: 'Gửi link đi', text: 'Đặt perlink.to/tên-bạn vào hồ sơ ứng tuyển, CV và các trang mạng xã hội.' },
    ],
    faq: [
      { q: 'Tôi tải lên được định dạng nào?', a: 'File glTF nhị phân (.glb) tối đa 15 MB, hỗ trợ nén Draco và meshopt. Từ Blender, Maya hay 3ds Max, hãy xuất sang .glb trước.' },
      { q: 'Tôi đặt được bao nhiêu mô hình trong phòng?', a: 'Một mô hình với gói miễn phí, năm với Starter, và tới 50 với Plus và Max.' },
      { q: 'Người xem trên điện thoại thấy gì?', a: 'Phần lớn điện thoại hiện đúng mô hình. Điện thoại ít bộ nhớ sẽ hiện ảnh của mô hình trên bục, để căn phòng vẫn mượt.' },
      { q: 'Tôi vẫn đăng được ảnh render, video và breakdown chứ?', a: 'Được. Thêm ảnh vào album trên trang và vào khung tranh trong phòng, thêm video từ YouTube, Vimeo hay TikTok lên trang.' },
      { q: 'Tôi có thể báo là đang tìm việc không?', a: 'Được. Khối Open to work hiện vị trí bạn muốn, nơi ở, làm từ xa, tại văn phòng hay kết hợp, ngày bắt đầu, CV và nút liên hệ, cả trên trang lẫn trong phòng.' },
      { q: 'Có miễn phí không?', a: 'Có. Một trang gồm portfolio, phòng 3D, một mô hình của riêng bạn và thống kê 30 ngày, miễn phí không giới hạn thời gian. Gói Starter 6 USD một tháng có thêm trang, năm mô hình và theme Pro.' },
      { q: 'Tôi dùng tên miền riêng được không?', a: 'Được, với gói Plus (20 USD một tháng, tối đa 3 tên miền) hoặc Max. Địa chỉ perlink.to vẫn hoạt động song song.' },
    ],
    ctaTitle: 'Đặt mô hình đẹp nhất của bạn lên bục',
    ctaText: 'Giữ địa chỉ của bạn, tải file .glb lên và cho studio biết bạn đang tìm việc.',
  },
}
