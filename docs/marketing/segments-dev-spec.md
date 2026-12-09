

# Perlink: tệp khách hàng tiềm năng và việc cho dev
 · 

## Tóm tắt
Perlink nên nhắm 4 tệp khách: người tặng quà dịp lễ, cặp đôi cưới, người làm portfolio 3D, và quán/tiệm nhỏ ở châu Á chat qua Zalo/LINE/KakaoTalk. Cái thiếu là lượt truy cập, không phải tỷ lệ chuyển đổi. Vì vậy dev nên ưu tiên những thứ mỗi người dùng tự mang người mới tới: trang được gửi đi cho người khác xem, clip chia sẻ được, landing page bắt tìm kiếm theo mùa.
Ba việc làm trước:

Gói Tết + Valentine 2027. Tết Đinh Mùi rơi vào 6/2/2027, Valentine 14/2. Cần lên sóng trước 10/1/2027 để Google kịp index và người dùng kịp làm. Mỗi trang chúc Tết hay trang tặng người yêu được gửi cho hàng chục người xem, và ai xem cũng thấy huy hiệu "Made with Perlink".

Quay clip 10 giây đi dạo trong phòng 3D. Người dùng đăng clip lên TikTok/IG/X, mỗi clip là một quảng cáo miễn phí có kèm địa chỉ perlink.to/tên. Đây cũng là tài sản marketing mạnh nhất mà @perlinkto đang thiếu.

Portfolio 3D cho dân 3D và dev đang tìm việc: tải mô hình .glb của mình vào phòng, thêm khối "Open to work". Trên X, nhóm này có nhiều cuộc trò chuyện thật nhất (phiên 9/12).
Phân tích trên X thêm hai tệp trả tiền được: founder (P5) và họa sĩ nhận commission (P6). Perlink không phục vụ trader/KOL tài chính.
Tài liệu này viết dựa trên code hiện tại, các tìm kiếm trên X ngày 9/12/2026 và tìm kiếm web. Em chưa có số đăng ký theo nguồn (truy vấn D1 bị chặn), nên chưa có thứ tự ưu tiên nào dựa trên số liệu thật.

## Các tệp khách hàng tiềm năng
Cả 4 tệp đều đã có template trong Perlink, nhưng mỗi tệp còn thiếu một hai thứ khiến họ chưa có lý do để chọn Perlink hoặc để rủ thêm người khác vào.
 | 
Tệp | 
Họ là ai | 
Bằng chứng | 
Perlink đã có | 
Còn thiếu
 | 
Tặng quà dịp lễ | 
Người làm trang chúc Tết, sinh nhật, Valentine, kỷ niệm để gửi cho người thân và người yêu. Việt Nam, Trung, Hàn, cộng đồng người Việt ở nước ngoài | 
Landing /valentine-website, /vi/web-tang-nguoi-yeu, /vi/thiep-sinh-nhat-online đã có. Theme tet và lixi có trong themePresets nhưng chưa có template hay landing Tết | 
Template gift-love, love-open-when, love-long-distance; giờ mở trang; khối thư; VietQR; nhắc ngày kỷ niệm (occasions.ts) | 
Template + landing chúc Tết / Lunar New Year; trang lì xì bằng VietQR; landing Valentine 2027
 | 
Cặp đôi cưới | 
Cặp đôi làm thiệp cưới online và website đám cưới, mạnh nhất ở Việt Nam | 
62% cặp đôi Mỹ làm website cưới (WeddingWire 2018). Có 14 template cưới (áo dài, song hỷ, rồng phượng, song ngữ…) và gói Wedding $8 | 
RSVP, link riêng cho từng khách (?to=Tên), xuất CSV, mật khẩu trang, 3D room | 
Thiết kế đủ rồi. Cần đưa tới đúng người vào mùa cưới; xem ý ở phần dưới
 | 
Portfolio 3D | 
Dev three.js, 3D artist (Blender, UE5), designer, sinh viên đang tìm việc | 
Trên X ngày 9/12: "3d portfolio" và "three.js portfolio" là nhóm có trò chuyện thật nhiều nhất (@zavrenn 14.8k view, @RafaTecXR #OpenToWork, @ero_isak, @vikramuiux). Xu hướng 2026: 3D tiết chế, ưu tiên điện thoại (svilenkovic) | 
Landing /3d-portfolio cho developer, designer, architect, photographer, student; template personal-resume | 
Không tải được mô hình .glb của chính mình vào phòng; không có khối "Open to work"; chưa có landing cho 3D artist
 | 
Quán và tiệm nhỏ ở châu Á | 
Café, tiệm nail/tóc, homestay, quán ăn bán hàng qua Zalo/LINE/KakaoTalk | 
Landing /qr-menu, /homestay-website, /vi/menu-online. Tìm web không thấy công cụ link-in-bio nào nói rõ có hỗ trợ LINE, Zalo hay KakaoTalk | 
Menu, giờ mở cửa, đặt lịch, VietQR, thẻ QR in được (qrCard.ts), share sheet Zalo/LINE/KakaoTalk | 
Danh sách icon mạng xã hội chỉ có zalo và whatsapp, chưa có LINE, KakaoTalk, Telegram, Messenger
Người làm "link in bio" chung chung không nằm trong danh sách: trên X tệp này gần như chỉ có quảng cáo của đối thủ, và Perlink khó thắng bằng giá hay tính năng cơ bản.

## Ý tưởng cho từng tệp
Mỗi ý tưởng ghi rõ ai làm: dev (sản phẩm), hoặc mkt (perlink_mkt làm nội dung và đăng bài, sau khi anh duyệt).

### Tặng quà dịp lễ

dev: 3 template Tết, dùng theme tet / lixi có sẵn:

"Chúc Tết gia đình": thư chúc, album ảnh năm cũ, khối VietQR "lì xì online".

"Tất niên công ty": dựa trên invite-year-end-party, thêm RSVP và đếm ngược.

"Lunar New Year greeting": bản en/zh/ko, bỏ VietQR.

dev: Thế giới 3D mùa Tết cho phòng (đèn lồng, hoa mai/đào) nếu làm kịp. Đây là phần hay để khoe trên mạng nhất.

dev: Landing /lunar-new-year-website và /vi/thiep-chuc-tet-online, dựng theo khuôn của /valentine-website.

mkt: Chuỗi bài "Make a Tet page for your family" từ 15/1; bài Valentine từ 1/2 trỏ về /valentine-website.

### Cặp đôi cưới

dev: Không cần tính năng mới. Có thể thêm một mẹo nhỏ trong dashboard lúc tạo trang cưới: "Đặt mật khẩu nếu trang có địa chỉ nhà". Lo lắng về riêng tư này có thật, và gói Wedding $8 đã bao gồm mật khẩu.

mkt: Mùa cưới ở Việt Nam cao điểm từ tháng 10 tới tháng 1 âm lịch, nên đẩy /vi/thiep-cuoi-online trên Facebook và các nhóm cưới hỏi trước Tết. Bài X ngày 13/12 đã lên lịch.

### Portfolio 3D

dev: Tải mô hình .glb của mình lên, đặt trên bục hoặc kệ trong phòng. Hiện phòng chỉ có mô hình dựng sẵn (modelManifest.ts, furnitureModels.ts).

dev: Khối "Open to work": vai trò, nơi ở, hình thức (remote/onsite), từ ngày nào, nút tải CV và nút liên hệ.

dev: Landing /3d-portfolio/3d-artist, thêm vào app/data/portfolio3d giống developer.ts.

dev: Quay clip 10 giây đi dạo trong phòng (xem phần đặc tả). Dùng chung cho mọi tệp, nhưng dân portfolio sẽ đăng clip nhiều nhất.

mkt: Tiếp tục trả lời các bài #threejs và "3d portfolio" trên X. Viết thread "How I built a 3D room that runs on a phone".

### Quán và tiệm nhỏ ở châu Á

dev: Thêm LINE, KakaoTalk, Telegram, Messenger vào danh sách icon mạng xã hội, kèm đúng dạng link của từng app (line.me/R/ti/p/@id, pf.kakao.com/…, t.me/…, m.me/…).

dev: Landing /line-link-in-bio (en/ja), /kakao-link-in-bio (ko) và /vi/link-zalo: một trang cho khách chat Zalo/LINE/KakaoTalk ngay, kèm menu và giờ mở cửa.

mkt: Bài before/after: menu ảnh chụp trên Zalo so với trang menu Perlink có thẻ QR đặt bàn.

## Phân tích trên X: founder, CEO, trader, KOL và các tệp khác
Trên X, tệp đáng làm nhất là họa sĩ nhận commission và founder (trả tiền được, hợp gói Plus có tên miền riêng). Trader/KOL đông nhưng nhiều tài khoản bán "signal" có dấu hiệu lừa đảo, nên chỉ nên phục vụ người làm nghiêm túc và phải có công cụ chống mạo danh.
Cách đo: tìm trên X ngày 9/12/2026, đếm số bài khác nhau trong 4 lần cuộn của tab Latest. Đây là mẫu nhỏ, chỉ dùng để so các tệp với nhau, không phải quy mô thị trường.
 | 
Tệp | 
Mẫu trên X | 
Họ đăng gì | 
Họ cần trên trang | 
Perlink đã có | 
Còn thiếu | 
Đánh giá
 | 
Founder, CEO | 
23 bài trong 7 ngày ("personal website/brand" + founder/CEO) | 
Phần lớn là ghostwriter và agency personal brand nói về founder. Có founder tự làm website cá nhân bằng AI trong 5 giờ | 
Trang một trang chỉn chu, tên miền riêng, công ty đã làm, báo chí nhắc tới, đặt lịch gọi, đăng ký bản tin | 
Form đặt lịch, form đăng ký bản tin, timeline, testimonials, video, blog, tên miền riêng (Plus $20) | 
Dải logo "As featured in" / báo chí; nút Cal.com/Calendly; template và landing cho founder | 
Nên làm. Ít người dùng nhưng sẵn trả tiền. Kênh tốt nhất là ghostwriter/agency qua chương trình affiliate 20%
 | 
Trader, KOL tài chính | 
19 bài trong 2 ngày ("join my telegram / vip group" + signals/trading) và 19 bài trong 2 ngày (mã giới thiệu Binance/Bybit/Bitget) | 
Kéo người vào Telegram, đăng kết quả "TP hit", mã giới thiệu sàn. Nhiều KOL Thái dùng Binance TH | 
Nút Telegram/Discord, mã giới thiệu có nút copy, tuyên bố rủi ro, chứng minh trang là thật | 
Icon Discord, X, YouTube; ngôn ngữ trang có tiếng Thái | 
Icon Telegram (đã có trong P1); khối mã giới thiệu; khối tuyên bố rủi ro; xác minh chủ trang | 
Không làm (anh James quyết định ngày 9/12/2026). Mạo danh KOL để lừa qua Telegram là chuyện có thật (Cybernews). Trang lừa đảo trên perlink.to có thể khiến cả tên miền bị trình duyệt cảnh báo
 | 
Họa sĩ nhận commission, rigger VTuber | 
21 bài có link carrd.co trong 3 ngày; "commissions open" xuất hiện trong tên hiển thị của rất nhiều tài khoản | 
Bảng giá, mẫu tranh, "DM sent", nhận đơn tháng 12 | 
Bảng giá, gallery, form đặt đơn, số slot còn trống, điều khoản, nút thanh toán | 
Bảng giá (menu), album ảnh, form có chọn dịch vụ, VietQR | 
Khối "Slots: 3/5 còn trống"; icon Ko-fi, PayPal, VGen; template commission sheet | 
Nên làm. Nhu cầu đều đặn và khớp với block sẵn có
 | 
Fan anime/Kpop ở Nhật (lit.link) | 
17 bài có link lit.link trong 2 ngày | 
Tìm bạn cùng thần tượng, trao đổi card, họa sĩ có bảng giá | 
Trang giới thiệu bản thân dễ thương, link mạng xã hội | 
Dashboard tiếng Nhật, template personal, 3D room | 
Không thiếu gì lớn | 
Để sau. Chỉ cần nội dung marketing bằng tiếng Nhật
So với phân tích đầu tài liệu: founder và họa sĩ commission là hai tệp mới đáng thêm vào. Trader/KOL tài chính không làm.

## Đặc tả cho dev
Tám việc, xếp theo thứ tự làm. Founder (P5) và họa sĩ commission (P6) là hai tệp anh James chọn ngày 9/12/2026. Hạn chót tính ngược từ Tết (6/2/2027) và Valentine (14/2/2027). Đường dẫn file là gợi ý theo code hiện tại; dev có thể chọn chỗ khác hợp hơn.

### P1. Icon LINE, KakaoTalk, Telegram, Messenger (1–2 ngày, xong trước 5/1/2027)
Việc nhỏ, mở đường cho tệp quán và tiệm ở Thái, Nhật, Hàn, Đài.

Thêm line, kakaotalk, telegram, messenger vào danh sách icon mạng xã hội, cạnh zalo và whatsapp.

Chuẩn hoá link giống cách commit cd5ee9d đã làm: người dùng gõ @shopname hoặc ID thì tự thành line.me/R/ti/p/@shopname, pf.kakao.com/…, t.me/…, m.me/….

Xong khi: gõ ID trần hoặc link đầy đủ đều mở đúng app trên iPhone và Android; không ai chèn được link javascript:.

### P2. Gói Tết + Valentine 2027 (xong trước 10/1/2027)

Template (app/data/pageTemplatesMore.ts hoặc một file mới trong templatesExtra/):

tet-family: thư chúc, album, khối VietQR lì xì, theme tet.

tet-year-end: dựa trên invite-year-end-party, có RSVP và đếm ngược.

lunar-new-year: bản en/zh/ko, không có VietQR, theme lixi.

Chữ có đủ bản vi/en/zh/ko (templateCopyVi.ts và các file dịch tương ứng).

Landing: /lunar-new-year-website, /vi/thiep-chuc-tet-online, cùng bản zh và ko; dựng theo khuôn /valentine-website. Thêm vào langPaths.ts, sitemap và hreflang. Mỗi trang cần ảnh OG riêng.

Tuỳ chọn: thế giới 3D "Tết" (đèn lồng, hoa mai/đào) trong app/utils/room/lands.ts. Hết thời gian thì bỏ.

Lưu ý: occasions.ts lưu ngày dạng MM-DD dương lịch. Tết đổi ngày mỗi năm, nên đừng thêm Tết vào nhắc ngày kỷ niệm khi chưa có bảng ngày âm lịch.

Xong khi:

3 template hiện trong /templates.

Landing chạy đủ 4 ngôn ngữ, có trong sitemap.

Nút trên landing mở /create với đúng template.

?utm_source= vẫn ghi vào signup_source.

### P3. Quay clip 10 giây trong phòng 3D (xong trước 20/1/2027)
Việc có nhiều đòn bẩy nhất: mỗi clip người dùng đăng là một quảng cáo có tên perlink.to.

Nút "Quay clip" trong phòng 3D.

Bấm vào thì camera tự đi một đường quay định sẵn khoảng 10 giây.

Ghi hình bằng canvas.captureStream(30) và MediaRecorder.

Định dạng:

Khung dọc 9:16, 720p.

Góc dưới có watermark perlink.to/<tên>, vẽ thẳng lên canvas.

Ra mp4 khi trình duyệt hỗ trợ (Safari), nếu không thì webm.

Lưu clip: chỉ tải về máy hoặc chia sẻ thẳng bằng Web Share API (navigator.share({ files })), thêm vào SiteShareSheet.vue. Không tải lên server, nên không tốn R2.

Ghi sự kiện: room_clip_recorded và room_clip_shared trong shared/analytics.ts.

Xong khi:

iPhone Safari và Android Chrome đều ra được file dưới 10 MB.

Tải file lên X, TikTok, Instagram Reels đều được.

Watermark đọc được trên màn hình điện thoại.

### P4. Portfolio 3D cho dân 3D và người tìm việc (xong trước 15/2/2027)

Tải mô hình .glb của mình lên:

Tối đa 15 MB, lưu trên R2.

Kiểm tra header glTF trước khi nhận file.

Nạp bằng GLTFLoader, có hỗ trợ Draco/meshopt.

Tự co theo bounding box, đặt trên bục hoặc kệ.

Điện thoại yếu thì thấy ảnh thumbnail thay cho mô hình.

Số mô hình được tải lên theo từng gói: chờ anh quyết (xem câu hỏi mở).

Khối "Open to work":

Nội dung: vai trò, nơi ở, remote/onsite, sẵn sàng từ ngày nào, link CV, nút liên hệ.

Thêm vào blockCatalog.ts, blocks.ts, types/bio.ts, siteI18n.ts (đủ 11 ngôn ngữ hiển thị).

Landing /3d-portfolio/3d-artist: thêm app/data/portfolio3d/artist.ts và khai báo trong paths.ts.

Xong khi:

Một file .glb khoảng 10 MB tải lên được, hiện trong phòng và xoay được.

Phòng vẫn chạy mượt trên iPhone 12.

Khối Open to work hiện ở cả trang thường lẫn trong phòng 3D.

### P5. Gói founder (xong trước 31/1/2027)

Khối "As featured in": dải logo báo và công ty, mỗi logo kèm link bài viết. Khối này dùng chung được cho shop và doanh nghiệp.

Nút "Book a call": mở link Cal.com hoặc Calendly có sẵn của người dùng. Form đặt lịch hiện tại vẫn giữ cho ai không dùng các công cụ này.

Template founder: bio ngắn, công ty đã làm (timeline), báo chí, bản tin, book a call. Theme tối giản.

Landing /founder-website và /vi/website-ca-nhan-founder. Nút chính dẫn vào gói Plus (tên miền riêng, dùng thử 7 ngày).

Xong khi: từ landing tạo được trang founder và gắn tên miền riêng trong dưới 10 phút, chạy thử bằng một tài khoản Plus thật.

### P6. Gói họa sĩ commission (xong trước 28/2/2027)

Khối "Commission status": mở/đóng nhận đơn, số slot còn trống (ví dụ 3/5), hàng chờ. Chủ trang sửa trong một chạm trên điện thoại.

Thêm icon Ko-fi, PayPal, VGen.

Template commission-sheet: bảng giá (block menu), gallery, điều khoản (block question), form đặt đơn có chọn gói, khối status.

Landing /commission-sheet (en, ja), dễ bắt từ khóa "commission sheet" và "料金表".

Xong khi: đổi trạng thái mở/đóng từ dashboard trên điện thoại hiện ngay trên trang; form đặt đơn đổ về inbox và xuất CSV được.

### P7. Nhân vật đại diện chủ trang trong phòng 3D (sau P3)
Trên X, một chi tiết nhỏ "có chính mình trong website" được 3.523 like (@benjitaylor, 5/12/2026). Phòng 3D của Perlink là chỗ tự nhiên nhất để làm việc này.

Nhân vật: một nhân vật nhỏ kiểu chibi đứng hoặc đi lại trong phòng. Chủ trang chọn kiểu tóc, màu áo, phụ kiện từ bộ có sẵn, không cần tải ảnh lên.

Hành vi: khách bấm vào thì nhân vật vẫy tay và hiện một câu chào do chủ trang viết. Có thể đặt nhân vật ngồi ở bàn, đứng cạnh kệ.

Liên kết P3: clip 10 giây quay cả nhân vật, để khoe trên mạng có "chính mình" trong đó.

Xong khi:

Đổi kiểu nhân vật trên điện thoại trong dưới 1 phút.

Phòng vẫn mượt trên iPhone 12.

Nhân vật hiện đúng trên cả 5 thế giới.

### P8. Trang chủ: học từ lit.link và Linktree (xong trước 15/1/2027)
Trang chủ perlink.to đã có ô claim tên ở đầu và cuối trang, FAQ, 3 bước và lưới template. Cả lit.link lẫn Linktree làm thêm những việc dưới đây mà Perlink chưa có.
 | 
Việc | 
lit.link / Linktree làm gì | 
Perlink nên làm
 | 
Hero có người thật | 
Cả hai đặt một người cạnh trang của họ ngay màn hình đầu ("Koy Sun, Lettering artist") | 
Hero hiện một trang điện thoại có người, rồi chuyển cảnh bước vào phòng 3D. Hiện hero chỉ có phong cảnh 3D, khách chưa thấy "cái này dành cho mình"
 | 
Template có nhân vật | 
Mockup có tên và nghề cụ thể | 
Đổi "Your Name" thành nhân vật mẫu có tên và nghề, vẫn giữ nhãn SAMPLE CONTENT. Không biến nhân vật mẫu thành lời khen giả
 | 
Tiêu đề đổi theo đối tượng | 
Linktree: "trusted by 70M+ musicians", chữ cuối tự đổi | 
"A personal website for creators / cafés / couples / artists", chữ cuối tự đổi. Không ghi số người dùng khi chưa có số thật
 | 
Phần chia sẻ | 
Linktree có hẳn một phần "Share your Linktree anywhere", kèm QR | 
Một phần riêng cho share sheet Zalo/LINE/KakaoTalk và QR in được. Đối thủ không có cái này
 | 
Phần thống kê | 
Linktree có thẻ số lớn: clicks, track plays, sales | 
Thẻ số minh hoạ thống kê theo trang và theo link, có ghi là ví dụ
 | 
Tính năng trả phí | 
lit.link gắn nhãn "lit.link+" lên từng thẻ tính năng | 
Gắn nhãn Starter / Plus lên thẻ tên miền riêng, mật khẩu, shop
 | 
Sửa trên điện thoại | 
lit.link: "Easy editing with just a mobile phone" | 
Thêm một câu và ảnh chụp dashboard trên điện thoại
 | 
Nút CTA | 
Linktree có nút "Get started for free" sau mỗi phần | 
Thêm nút claim sau phần 3D world và phần template
 | 
Trang người dùng thật | 
Linktree có Creator Profile Directory; lit.link dùng hashtag để người dùng khoe trang | 
Trang /showcase gồm các trang công khai mà chủ trang tự đồng ý cho hiện; liên quan chuỗi "Show your Perlink" của marketing
Không nên học theo: khung quảng cáo nổi che nội dung của lit.link, và số người dùng hay logo báo chí khi Perlink chưa có thật.

Xong khi:

Hero mới, nhân vật mẫu, phần chia sẻ, phần thống kê và nhãn gói đều lên ở cả 5 ngôn ngữ dashboard.

Tỷ lệ khách bấm Claim trên trang chủ được đo trước và sau khi đổi (sự kiện trong shared/analytics.ts).

## Đo lường
Mỗi việc có một con số chính, đọc từ trang funnel superadmin (server/api/superadmin/funnel.get.ts) hoặc từ bảng analytics. Chốt số sau 4 tuần kể từ ngày lên sóng.
 | 
Việc | 
Số chính | 
Đo ở đâu | 
Ngưỡng coi là đáng làm tiếp
 | 
P1 Icon nhắn tin | 
Số trang có icon LINE/KakaoTalk/Telegram/Messenger | 
Đếm trong block socials của bio_pages | 
Chưa đặt: chưa có số gốc
 | 
P2 Tết + Valentine | 
Trang mới tạo từ 3 template Tết; đăng ký có signup_source là trang Perlink của người khác (badge) | 
profiles.signup_source, bio_pages theo template | 
So với cùng kỳ Valentine 2026 nếu có số
 | 
P3 Clip phòng 3D | 
room_clip_recorded, room_clip_shared; đăng ký từ tiktok/instagram/x | 
shared/analytics.ts, profiles.signup_source | 
Tỷ lệ quay xong rồi chia sẻ
 | 
P4 Portfolio 3D | 
Trang có mô hình .glb; trang có khối Open to work; lượt vào /3d-portfolio/3d-artist | 
bio_pages, thống kê landing | 
Chưa đặt
Tất cả link marketing gắn ?utm_source=<kênh>&utm_medium=social&utm_campaign=<việc> để biết đăng ký đến từ đâu (ví dụ utm_campaign=tet2027).

## Câu hỏi mở cho anh James

Thứ tự P1→P4 có ổn không, hay làm clip phòng 3D (P3) trước cả gói Tết?

Gói nào được tải mô hình .glb lên, mỗi gói bao nhiêu mô hình? Ví dụ: Free 1, Starter 5, Plus không giới hạn.

Clip phòng 3D có cho khách ghé thăm quay không, hay chỉ chủ trang?

Cho phép perlink_mkt chạy truy vấn D1 chỉ đọc, để có số gốc trước khi làm và đặt ngưỡng ở phần Đo lường.

Có làm thế giới 3D Tết không, nếu phải lùi P3 thêm một tuần?

Có mời ghostwriter và agency personal brand vào chương trình affiliate để đưa founder về không? Việc mời cần anh duyệt từng tin nhắn.

## Nguồn

WeddingWire Newlywed Report 2018

3D portfolio trends 2026 (svilenkovic.com)

Tìm kiếm trên X ngày 9/12/2026, ghi trong docs/marketing/x-log.md

Code Perlink tại commit dbece9f

Cybernews: kẻ mạo danh KOL crypto trên Telegram lừa 1,4 triệu USD

Skadden: finfluencer dưới sự giám sát ở EU và UK (10/2026)