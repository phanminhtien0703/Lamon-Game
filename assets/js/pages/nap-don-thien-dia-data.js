/* ==========================================================================
   Dữ liệu Sự Kiện: [SỰ KIỆN] NẠP ĐƠN THIÊN ĐỊA - Thần Ma Giáng Thế
   Tách riêng khỏi JS giao diện để dễ bảo trì và cập nhật mốc quà.
   ========================================================================== */
(function (global) {
    'use strict';

    global.TMGT_THIEN_DIA_DATA = [
        {
            id: '360k',
            label: 'Mốc 360K',
            shortLabel: '360K',
            tag: '',
            thien: {
                coverImg: '/images/tmgt/goi-thien-360k.webp',
                ruby: 'Ruby*5.000',
                kcCard: 'Thẻ 980 KC*50',
                highlights: [
                    { text: 'Bộ Trang Bị Biến Dị Đồ Thần Tái Thế*1' },
                    { text: '★Rồng Tiên Cưỡi Mây-Tọa Kỵ*1' },
                    { text: 'Đấu Chiến Thắng Phật Hồn*1' },
                    { text: 'Bộ Trang bị Chiến hồn (6 món)*1' }
                ],
                materials: [
                    'Lệnh Tước Vị*10', 'Rượu Exp X3*5', 'Thẻ Làm Mới Boss*50', '200 Vạn KNB*7',
                    'Tinh Hoa Linh Vũ - Sơ*30', 'Tinh Hoa Linh Khí - Sơ*30', 'Đan Tiến Bậc Tọa Kỵ*50',
                    'Đan Tiến Bậc Đồng Hành*50', 'Tinh Hoa Bội Sức - Sơ*50', 'Tinh Hoa Dấu Chân - Sơ*20',
                    'Tinh Hoa Thần Binh - Sơ*20', '5000 Huyền Tinh*1'
                ]
            },
            dia: {
                coverImg: '/images/tmgt/goi-dia-360k.webp',
                ruby: 'Ruby*5.000',
                kcCard: 'Thẻ 980 KC*50',
                highlights: [
                    {
                        text: 'Đồ Giám Đỏ',
                        subItems: [
                            'Giám Hồng Anh*5', 'Giám Bích Lạc*5', 'Giám Bạch Lộ*5', 'Giám Tử Hà*5',
                            'Sáng Thế Chân Long*5', 'Sáng Thế Chu Tước*5', 'Sáng Thế Kỳ Lân*5', 'Sáng Thế Thanh Long*5'
                        ]
                    },
                    { text: 'Ảo Hóa Tọa Kỵ Mặc Ngọc Kỳ Long*1' },
                    { text: 'Bộ Ảo Hóa Trang Bị Năm Mới Đại Cát (6 món)*1' }
                ],
                materials: [
                    'Rượu EXP X3*5', 'Thẻ Làm Mới BOSS*50', '200 Vạn KNB*7',
                    'Tinh Hoa Linh Vũ - Sơ*30', 'Tinh Hoa Linh Khí - Sơ*30', 'Đan Tiến Bậc Tọa Kỵ*50',
                    'Đan Tiến Bậc Đồng Hành*50', 'Tinh Hoa Bối Sức - Sơ*50', 'Tinh Hoa Dấu Chân - Sơ*20',
                    'Tinh Hoa Thần Binh - Sơ*20', '5000 Huyền Tinh*1', 'Vé Rút Minh Văn*50',
                    'Lệnh Tầm Bảo TB*100', 'Lời Bày Tỏ*5'
                ]
            }
        },
        {
            id: '720k',
            label: 'Mốc 720K',
            shortLabel: '720K',
            tag: '',
            thien: {
                coverImg: '/images/tmgt/goi-thien-720k.webp',
                ruby: 'Ruby*8.000',
                kcCard: 'Thẻ 1980 KC*50',
                highlights: [
                    { text: 'Trang Bị Càn Khôn (Tăng Thuộc Tính Tấn Công Và Sinh Lực)*1' },
                    { text: 'Đá SSSR Thức Tỉnh Chiến Hồn: Thợ Săn Ác Ma*1' },
                    { text: 'Bộ Ảo Hóa Trang Phục - Mùa Hè Sôi Động*1' }
                ],
                materials: [
                    'Lệnh Tước Vị*20', 'Vé Boss (chọn)*30', 'Thẻ Làm Mới Boss*50',
                    'Chiến hồn - Mãnh Hổ*1', 'Chiến hồn - Hùng Sư*1', 'Chiến hồn - Nộ Giao*1',
                    'Chiến hồn - Cuồng Long*1', 'Chiến hồn - Cự Tê*1', 'Chiến hồn - Thương Lang*1',
                    'Đan Long Hồn - Cực*1', 'Đan Long Thần - Thánh*1',
                    'Hộp Nội Sứ Càn Khôn*20', 'Hộp Ngoại Sứ Càn Khôn*20', 'Càn Khôn Huyền Thiết*30',
                    'Lệnh Tầm Bảo TB*500', 'Rương Đá LV8*5', '★Nguyên Thế Chiến Kỷ*1',
                    'Chiến Hồn Giáp*6', 'Đá Khai Ngộ Linh Thân*2', 'Rượu Exp X3*5'
                ]
            },
            dia: {
                coverImg: '/images/tmgt/goi-dia-720k.webp',
                ruby: 'Ruby*8.000',
                kcCard: 'Thẻ 1980 KC*50',
                highlights: [
                    { text: 'Bộ Ảo Hóa Trang Phục - Giáng Sinh Vui Vẻ (7 món)*1' },
                    { text: 'Ảo Hóa Tọa Kỵ Tàu Lượn Vui Vẻ*1' },
                    { text: 'Bộ Ảo Hóa Cánh Đả Kim I (7 món)*1' }
                ],
                materials: [
                    'Vé Boss (chọn)*30', 'Thẻ Làm Mới BOSS*50',
                    'Đan Long Huyết - Thượng*1', 'Đan Long Nguyên - Trân*1',
                    'Đan Long Hồn - Cực*1', 'Đan Long Thần - Thánh*1',
                    'Hộp Nội Sứ Càn Khôn*20', 'Hộp Ngoại Sứ Càn Khôn*20',
                    'Lệnh Tầm Bảo TB*200', 'Lệnh Tầm Bảo Linh Dược*100', 'Lệnh Tầm Bảo Long Trang*100',
                    'Vé Rút Minh Văn*100', 'Rương Đá Lv8*8', 'Rượu EXP X3*5',
                    'Đá Đột Phá Thức Tỉnh*30', 'Lời Bày Tỏ*5', '5000 Huyền Tinh*5', '200 Vạn KNB*10'
                ]
            }
        },
        {
            id: '1m120',
            label: 'Mốc 1M120',
            shortLabel: '1M120',
            tag: '',
            thien: {
                coverImg: '/images/tmgt/goi-thien-1m120.webp',
                ruby: 'Ruby*15.000',
                kcCard: 'Thẻ 3280 KC*50',
                highlights: [
                    { text: 'Luân Hồi Trang: Bộ Chiến Thần*1' },
                    { text: 'Thú Cưỡi Thần Long - Kim Lân Thiên Long*1' },
                    { text: 'Đá SSSR Thức Tỉnh Chiến Hồn: Thần Long Đại Đế*1' },
                    { text: 'Trứng Rồng Thượng Cổ*5' },
                    { text: 'Trứng Rồng Viễn Cổ*5' },
                    { text: 'Bộ Trang Bị Cánh Truyền Kỳ I*1' }
                ],
                materials: [
                    'Lệnh Tước Vị*30', 'Vé Boss (chọn)*50', 'Thẻ Làm Mới Boss*100',
                    'Rượu Exp X3*10', '200 Vạn KNB*40',
                    'Quà Thẻ Đồ Giám Ma Côn*30', 'Quà Thẻ Đồ Giám Lợi Khí*30', 'Quà Thẻ Đồ Giám Chân Tiên*30',
                    'Quà Thẻ Đồ Giám Thiên Tướng*30', 'Quà Thẻ Đồ Giám Kỳ Hiệp*30', 'Quà Thẻ Đồ Giám Tiên Nữ*30',
                    'Quà Thẻ Đồ Giám Tà Mị*30', 'Quà Thẻ Đồ Giám Ảo Thú*30', 'Lệnh Tầm Bảo TB*500',
                    'Quà Thẻ Đồ Giám Manh Thú*80', 'Quà Thẻ Đồ Giám Tinh Tướng*80'
                ]
            },
            dia: {
                coverImg: '/images/tmgt/goi-dia-1m120.webp',
                ruby: 'Ruby*15.000',
                kcCard: 'Thẻ 3280 KC*50',
                highlights: [
                    { text: 'Hệ Thống Hồn Linh: Rương Tiên Khung Lăng Chủ*20' },
                    { text: 'Ảo Hóa Tọa Kỵ Ảo Long Thất Sắc*1' },
                    { text: 'Bộ Ảo Hóa Cánh Đả Kim II (7 món)*1' }
                ],
                materials: [
                    'Vé Boss (chọn)*50', 'Thẻ Làm Mới BOSS*100', 'Rượu EXP 3*10', '200 Vạn KNB*40',
                    'Lệnh Tầm Bảo TB*500', 'Lệnh Tầm Bảo Linh Dược*200', 'Lệnh Tầm Bảo Long Trang*200',
                    'Lệnh Tầm Bảo Phong Ma*200', 'Lệnh Tầm Bảo Thiên Khải*200', 'Vé Rút Minh Văn*200',
                    'Ngũ Giới Linh Côn*20', 'Truyền Thuyết Thần Linh*20', 'Như Hoa Như Ngọc*20', 'Thượng Cổ Kỳ Thú*20',
                    'Đá Tiên Phụng*1', 'Đá Thiên Phụng*1', 'Đá Kim Phụng*1', 'Đá Đặc Quyền Lv13*2',
                    'Rương Đá Lv8*8', 'Tiên Tinh Cầu Vồng*2', 'Thần Tinh Cầu Vồng*1'
                ]
            }
        },
        {
            id: '2m4',
            label: 'Mốc 2M4',
            shortLabel: '2M4',
            tag: '',
            thien: {
                coverImg: '/images/tmgt/goi-thien-2m4.webp',
                ruby: 'Ruby*25.000',
                kcCard: 'Thẻ 6480 KC*50',
                highlights: [
                    { text: 'Bộ Biến Dị Thời Trang Vương Giả*1' },
                    { text: 'Luân Hồi Trang: Bộ Lôi Thần*1' },
                    { text: 'Bộ Thời Trang Truyền Kỳ Thần Binh*1' },
                    { text: 'Khắc Văn Đỏ Cuồng Chiến*1' },
                    { text: 'Khắc Văn Đỏ Né Tránh*1' },
                    { text: 'Khắc Văn Đỏ Chính Xác*1' },
                    { text: 'Khắc Văn Đỏ Kháng Bạo*1' }
                ],
                materials: [
                    'Lệnh Tước Vị*50', 'Vé Boss (chọn)*100', 'Thẻ Làm Mới Boss*200', 'Rượu Exp X3*25',
                    '200 Vạn KNB*30', 'Ma Tinh*15', 'Lệnh Tầm Bảo TB*400', 'Vé Rút Minh Văn*400',
                    'Huyền Ngọc - Giới*20', 'Huyền Ngọc - Bội*20', 'Đá Thánh Trang - Trang Bị*100',
                    'Đá Thánh Trang - Tiên Khí*50', 'Đá Tẩy Luyện Hoàn Mỹ*30', 'Thiên Nguyên Châu*30',
                    'Rượu EXP 3*10', 'Tinh Hồn Cao*50', 'Đá Con Giáp*30', '10000 Huyền Tinh*2',
                    'Đan Long Hồn - Cực*2', 'Đan Long Thần - Thánh*2', 'Đá Khai Ngộ Linh Thân*5',
                    'Rương Đá LV8*5', 'Càn Khôn Huyền Thiết*100', 'Lệnh Tầm Bảo TB*1000',
                    'Quà Thẻ Luyện Ngục Quân Đoàn*20', 'Quà Thẻ Ngũ Phương Tinh Quân*20',
                    'Quà Thẻ Thượng Cổ Kỳ Thú*20', 'Quà Thẻ Mỹ Nữ Như Vân*20',
                    'Quà Thẻ Như Hoa Như Ngọc*20', 'Quà Thẻ Truyền Thế Thần Binh*20'
                ]
            },
            dia: {
                coverImg: '/images/tmgt/goi-dia-2m4.webp',
                ruby: 'Ruby*25.000',
                kcCard: 'Thẻ 6480 KC*50',
                highlights: [
                    { text: 'Hắc Ám Thần Trang: Tế Ma (5 món)*1', sheetMatch: { category: 'Hắc Ám Thần Trang', keyword: 'tế ma' } },
                    { text: 'Hắc Ám Thần Trang: Ảnh Huyễn (5 món)*1', sheetMatch: { category: 'Hắc Ám Thần Trang', keyword: 'ảnh huyễn' } },
                    { text: 'Hắc Ám Thần Trang: Quỷ Mị (5 món)*1', sheetMatch: { category: 'Hắc Ám Thần Trang', keyword: 'quỷ mị' } },
                    { text: 'Rương Tự Chọn Khắc Văn Đỏ*4' },
                    { text: 'Ảo Hóa Cánh Tống Diệp Phi Vũ*1' },
                    { text: 'Ảo Hóa Tọa Kỵ Hương Tống Kinh Đào*1' }
                ],
                materials: [
                    'Vé Boss (chọn)*100', 'Thẻ Làm Mới BOSS*200', 'Rượu EXP 3*25', '200 Vạn KNB*30',
                    'Lệnh Tầm Bảo TB*1000', 'Lệnh Tầm Bảo Thiên Khải*400', 'Vé Rút Minh Văn*400',
                    'Huyền Ngọc Giới*15', 'Huyền Ngọc Bội*15', 'Đá Thánh Trang - Trang Bị*100',
                    'Đá Thánh Trang - Tiên Khí*50', 'Đá tẩy Luyện Hoàn Mỹ*30', 'Thiên Nguyên Châu*30',
                    'Tinh Hồn - Cao*50', 'Đá Con Giáp*30', '5000 Huyền Tinh*4', 'Đá Khai Ngộ Linh Thân*5',
                    'Rương Đá Lv8*5', 'Quà Thẻ Luyện Ngục Quân Đoàn*20', 'Quà Thẻ Ngũ Phương Tinh Quân*20',
                    'Quà Thẻ Mỹ Nữ Như Vân*20', 'Quà Thẻ Truyền Thế Thần Binh*20',
                    'Đá Tiên Phụng*1', 'Đá Thiên Phụng*1', 'Đá Kim Phụng*1', 'Đá Đặc Quyền Lv13*4',
                    'Tiên Tinh Cầu Vồng*3', 'Thần Tinh Cầu Vồng*2', 'Đan Long Hồn - Cực*2', 'Đan Long Thần - Thánh*2'
                ]
            }
        },
        {
            id: '3m6',
            label: 'Mốc 3M6',
            shortLabel: '3M6',
            tag: '',
            thien: {
                coverImg: '/images/tmgt/goi-thien-3m6.webp',
                ruby: 'Ruby*50.000',
                kcCard: 'Thẻ 10000 KC*50',
                highlights: [
                    { text: 'Bộ Biến Dị Hồ Kịch Hổ Khúc*1' },
                    { text: 'Bộ Trang Bị Truyền Kỳ Nguyên Thần I*1' },
                    { text: 'Bộ Trang Bị Truyền Kỳ Dấu Chân*1' }
                ],
                materials: [
                    'Lệnh Tước Vị*100', 'Vé Boss (chọn)*200', 'Thẻ Làm Mới Boss*300', 'Rượu Exp X3*25',
                    'Lệnh Tầm Bảo Long Trang*1000', 'Rương Hồng Liên - Cực*2',
                    'Đá Nguyên Tố Hỏa*1', 'Đá Nguyên Tố Băng*1', 'Đá Nguyên Tố Lôi*1', 'Đá Nguyên Tố Hư*1',
                    'Đá Hỏa Linh*30', 'Đá Băng Linh*30', 'Đá Lôi Linh*30', 'Đá Hư Linh*30',
                    'Đá Tẩy Luyện Hoàn Mỹ*50', 'Thiên Nguyên Châu*150', 'Tiên Nguyên Châu*80',
                    'Rượu EXP 3*30', 'Tinh Hồn Cao*200', 'Càn Khôn Huyền Thiết*300', 'Càn Khôn Ma Năng*20',
                    '10000 Huyền Tinh*8', 'Hộp Huyền Tinh May Mắn*100',
                    'Chiến hồn - Mãnh Hổ*20', 'Chiến hồn - Hùng Sư*20', 'Chiến hồn - Nộ Giao*20',
                    'Chiến hồn - Cuồng Long*20', 'Chiến hồn - Thương Lang*20', 'Chiến hồn - Cự Tê*20',
                    'Đá Khai Ngộ Linh Thân*8', 'Đá Thần Trang - Trang Bị*50', 'Đá Thần Trang - Trang Sức*200',
                    'Đá Khải Linh Lv10*1', 'Đá Khải Huyền Lv10*1', 'Đá Phụng Huyết Lv10*3', 'Đá Long Lân Lv10*3',
                    'Tinh Thước Linh Châu*100', 'Thất Sát Linh Phách*100', 'Thiên Cơ Mệnh Hồn*100',
                    'Băng Sương Tinh Ngấn*100', 'Mạc Vân Kỳ Thạch*100', 'Danh hiệu Bạo Tẩu Tự chọn*1',
                    'Tinh Hoa Kim*10', 'Tinh Hoa Mộc*10', 'Tinh Hoa Thổ*10', 'Tinh Hoa Hỏa*10', 'Tinh Hoa Thủy*10'
                ]
            },
            dia: {
                coverImg: '/images/tmgt/goi-dia-3m6.webp',
                ruby: 'Ruby*50.000',
                kcCard: 'Thẻ 10000 KC*50',
                highlights: [
                    { text: 'Hắc Ám Thần Trang: Ma Vực (5 món)*1', sheetMatch: { category: 'Hắc Ám Thần Trang', keyword: 'ma vực' } },
                    { text: 'Hệ Thống Định Chế: Hồi Sinh Chip Tùy Chỉnh*1' },
                    { text: 'Bộ Ảo Hóa Tọa Kỵ Truyền Kỳ (6 Món)*1' },
                    { text: 'Thủ Hộ Linh: Rương TB Thủ Hộ Linh Cam*30' },
                    { text: 'Bộ Ảo Hóa Biến Dị Vui Vẻ Bất Tận (7 Món)*1', sheetMatch: { exactName: 'Vui Vẻ Bất Tận' } }
                ],
                materials: [
                    'Vé Boss (chọn)*200', 'Thẻ Làm Mới BOSS*300', 'Lệnh Tầm Bảo Long Trang*500',
                    'Lệnh Tầm Bảo Thiên Khải*500', 'Vé Rút Minh Văn*500', 'Rương Hồng Liên Cực*2',
                    'Đá Nguyên Tố Hỏa*1', 'Đá Nguyên Tố Băng*1', 'Đá Nguyên Tố Lôi*1', 'Đá Nguyên Tố Hư*1',
                    'Đá Hỏa Linh*30', 'Đá Băng Linh*30', 'Đá Lôi Linh*30', 'Đá Hư Linh*30',
                    'Đá tẩy Luyện Hoàn Mỹ*50', 'Thiên Nguyên Châu*150', 'Tiên Nguyên Châu*80',
                    'Rượu EXP 3*30', 'Tinh Hồn - Cao*100', 'Càn Khôn Ma Năng*10', '5000 Huyền Tinh*10',
                    'Đá Thần Trang - Trang Bị*50', 'Đá Thần Trang - Trang Sức*200',
                    'Đá Tiên Phụng*1', 'Đá Thiên Phụng*1', 'Đá Kim Phụng*1', 'Đá Đặc Quyền Lv14*2',
                    'Tiên Tinh Cầu Vồng*5', 'Thần Tinh Cầu Vồng*2', 'Rương Long Tinh-Trân 1*1'
                ]
            }
        },
        {
            id: '7m2',
            label: 'Mốc 7M2',
            shortLabel: '7M2',
            tag: '',
            thien: {
                ruby: 'Thẻ 10000 Ruby*10',
                kcCard: 'Thẻ 20000 KC*50',
                highlights: [
                    { text: 'Chung Yên Thánh Long*1', sheetMatch: { exactName: 'Chung Yên Thánh Long' } },
                    { text: 'Ảo Hóa Tuyệt Địa Cầu Sinh*1' },
                    { text: 'Bộ Ảo Hóa Đồng Hành*1' },
                    { text: 'Bộ Ảo Hóa Cánh*1' },
                    { text: 'Bộ Ảo Hóa Hàn Băng*1' }
                ],
                materials: [
                    'Lệnh Tước Vị*300', 'Vé Boss (Chọn)*300', 'Thẻ Làm Mới BOSS*500', 'Rượu EXP 3*50',
                    'Rương Chọn T.Bị Phụng Hoàng Hồng*5', 'Rương Chọn T. Bị Kỳ Lân Hồng*5',
                    'Rương Chọn T.Bị Thương Long Hồng*5', 'Rương Chọn T.Bị U Huỳnh Hồng*5',
                    'Rương Chọn T.Bị Chúc Chiếu Hồng*5', 'Rương Chọn T.Bị Hắc Thú Hồng*5',
                    'Rương Chọn T.Bị Ảnh Báo Hồng*5', 'Rương Chọn T.Bị Cự Long Hồng*5',
                    'Rương Chọn T.Bị Thụy Thú Hồng*5', 'Rương Chọn T.Bị Nhai Tí Hồng*5',
                    'Càn Ngọc Công Lv6*6', 'Càn Ngọc Xuyên Giáp Lv6*6', 'Càn Ngọc Phòng Lv6*6',
                    'Càn Ngọc Đỡ Đòn Lv6*6', 'Càn Ngọc Phản Đòn Lv6*6', 'Càn Ngọc Hút HP Lv6*6',
                    'Càn Khôn Huyền Thiết*100', 'Tượng Thần Khí Hồn*50',
                    'Rương Chọn Thần Kỹ Chiến Thần*3', 'Rương Chọn Thần Kỹ Lôi Thần*3', 'Rương Chọn Thần Kỹ Thiên Thần*3',
                    'Thất Khiếu Tiên Đan*100', 'Chân Nguyên Linh Đan*100', 'Cửu Uẩn Tiên Đan*100', 'Hồng Mông Linh Đan*100',
                    'Rương Tinh Thần Thần Khí*1', 'Sinh Linh Diễm*5', 'U Minh Địa Hỏa*5',
                    'Thiên Cơ Mệnh Hồn*100', 'Thiên Khu Mệnh Hồn*100', 'Tử Vi Mệnh Hồn*100',
                    'Rương Tinh Hoa Ngũ Hành (Chọn)*30', 'Rương Ngũ Hành Chiến Nhẫn*30',
                    'Rương Ngũ Hành Chiến Bào*50', 'Rương Ngũ Hành Chiến Giới*50', 'Rương Ngũ Hành Chiến Bội*50',
                    'Rương Chiến Liên Ngũ Hành*50', 'Rương Chiến Phù Ngũ Hành*50', 'Rương Ngũ Hành Chiến Oản*50',
                    'Rương Ngũ Hành Chiến Khôi*50', 'Rương Ngũ Hành Chiến Khố*50', 'Rương Ngũ Hành Chiến Ngoa*50',
                    'Đá Thần Hổ*30', 'Đá Hoàng Long*15', 'Đá Thiên Long*30', 'Đá Chân Long*30',
                    'Tinh Hoa Tiên Vũ - Cao*150', 'Tinh Hoa Linh Văn - Cao*150', 'Tinh Hoa Hồn Khí - Cao*150', 'Tinh Hoa Thuần Thuẫn - Cao*150',
                    'Bạo Viên Thú Hồn*200', 'Man Tượng Thú Hồn*100', 'Nộ Giao Thú Hồn*80'
                ]
            },
            dia: {
                ruby: 'Thẻ 5000 Ruby*20',
                kcCard: 'Thẻ 20000 KC*50',
                highlights: [
                    { text: 'Hệ Thống Trang Bị Tứ Thánh: Chu Tước*1', sheetMatch: { category: 'Tứ Thánh Trang', keyword: 'chu tước ly hỏa' } },
                    { text: 'Hắc Ám Thần Trang: Vong Linh (5 món)*1', sheetMatch: { category: 'Hắc Ám Thần Trang', keyword: 'vong linh' } },
                    { text: 'Hắc Ám Thần Trang: Huyết Ma (5 món)*1', sheetMatch: { category: 'Hắc Ám Thần Trang', keyword: 'huyết ma' } },
                    { text: 'Hắc Ám Thần Trang: Địa Ngục (5 món)*1', sheetMatch: { category: 'Hắc Ám Thần Trang', keyword: 'địa ngục' } },
                    { text: 'Bộ Ảo Hóa Biến Dị Cún Con Mùa Hè (7 món)*1' }
                ],
                materials: [
                    'Vé Boss (chọn)*300', 'Thẻ Làm Mới BOSS*500', 'Rượu EXP X3*50',
                    'Càn Ngọc Công Lv7*6', 'Càn Ngọc Xuyên Giáp Lv7*6', 'Càn Ngọc Phòng Lv7*6',
                    'Càn Ngọc Đỡ Đòn Lv7*6', 'Càn Ngọc Phản Đòn Lv7*6', 'Càn Ngọc Hút HP Lv7*6',
                    'Tượng Thần Khí Hồn*80',
                    'Rương Chọn Thần Kỹ Chiến Thần*3', 'Rương Chọn Thần Kỹ Lôi Thần*3', 'Rương Chọn Thần Kỹ Thiên Thần*3',
                    'Thất Khiếu Tiên Đan*100', 'Chân Nguyên Linh Đan*100', 'Cửu Uẩn Tiên Đan*100', 'Hồng Mông Linh Đan*100',
                    'Sinh Linh Diễm*5', 'U Minh Địa Hỏa*5', 'Đá Đột Phá Tinh Hỏa*5',
                    'Thiên Cơ Mệnh Hồn*100', 'Thiên Khu Mệnh Hồn*100', 'Tử Vi Mệnh Hồn*80',
                    'Rương Tinh Hoa Ngũ Hành (Chọn)*20', 'Rương Ngũ Hành Chiến Nhẫn*20',
                    'Rương Ngũ Hành Chiến Bào*50', 'Rương Ngũ Hành Chiến Giới*50', 'Rương Ngũ Hành Chiến Bội*50',
                    'Rương Chiến Liên Ngũ Hành*50', 'Rương Chiến Phù Ngũ Hành*50', 'Rương Ngũ Hành Chiến Oản*50',
                    'Rương Ngũ Hành Chiến Khôi*50', 'Rương Ngũ Hành Chiến Khố*50', 'Rương Ngũ Hành Chiến Ngoa*50',
                    'Đá Thần Hổ*30', 'Đá Hoàng Long*15', 'Đá Thiên Long*30',
                    'Tinh Hoa Tiên Vũ - Cao*100', 'Tinh Hoa Linh Văn - Cao*100', 'Tinh Hoa Hồn Khí - Cao*100', 'Tinh Hoa Thần Thuẫn Cao*100',
                    'Bạo Viên Thú Hồn*200', 'Man Tượng Thú Hồn*200', 'Nộ Giao Thú Hồn*80',
                    'Lệnh Tầm Bảo Thiên Khải*500', 'Đá Tiên Phụng*1', 'Đá Thiên Phụng*1', 'Đá Kim Phụng*1',
                    'Đá Đặc Quyền Lv13*3', 'Đá Đặc Quyền Lv14*3',
                    'Linh Dược Công*15', 'Linh Dược Phòng*15', 'Linh Dược HP*15',
                    'Tiên Tinh Cầu Vồng*8', 'Thần Tinh Cầu Vồng*3', 'Rương Long Tinh-Trân 1*2'
                ]
            }
        },
        {
            id: '10m8',
            label: 'Mốc 10M8',
            shortLabel: '10M8',
            tag: '',
            thien: {
                ruby: 'Thẻ 10000 Ruby*15',
                kcCard: 'Thẻ 50000 KC*30',
                highlights: [
                    { text: 'Bộ Thánh Trang - Thanh Long*1', sheetMatch: { category: 'Thanh Long Thánh Trang', keyword: 'thanh long huyền âm' } },
                    { text: 'Thương Lan Xích Kỳ*1', sheetMatch: { exactName: 'Thương Lan Xích Kỳ Lân' } },
                    { text: 'Bộ Ảo Hóa Biến Dị - Phúc Thố Hạ Xuân*1' },
                    { text: 'Bộ Tọa Kỵ - Tọa Kỵ Truyền Kỳ III*1' },
                    { text: 'Bộ Tọa Kỵ - Tọa Kỵ Truyền Kỳ IV*1' }
                ],
                materials: [
                    'Lệnh Tước Vị*700', 'Vé Boss (chọn)*500', 'Thẻ Làm Mới BOSS*800', 'Rượu EXP 3*100',
                    'Đan Động Du Hợi*1', 'Đan Thiên Túc Cẩu*1', 'Đan Nhân Huân Dậu*1', 'Đan Hóa Cang Thân*1',
                    'Đá Đỏ LV10*8', 'Đá Xanh Lv10*8', 'Thần Tinh - Huy Toàn*30', 'Thời Tinh - Không Toàn*30',
                    'Càn Khôn Huyền Thiết*100', 'Thần Tinh Hỏa*5', 'Cửu U Tổ Hỏa*5',
                    'Thất Sát Linh Phách*100', 'Linh Phách Phá Quân*100', 'Tinh Phách Phi Vũ*150',
                    'Thiên Chuyển Băng Ti*150', 'Đá Linh Lung*150', 'Kinh Lôi Linh Thiết*150',
                    'Rương Thánh Vật Thượng Cổ*1', 'Vật Liệu Dị Hỏa Hiếm*800',
                    'Đá Thánh Trang - Trang Bị*7000', 'Đá Thánh Trang - Tiên Khí*100',
                    'Đá Thần Trang - Trang Bị*100', 'Đá Thần Trang - Trang Sức*200',
                    'Tinh Hoa Tiên Vũ - Cao*300', 'Tinh Hoa Linh Văn - Cao*300', 'Tinh Hoa Hồn Khí - Cao*300', 'Tinh Hoa Thuần Thuẫn - Cao*300',
                    'Bạo Viên Thú Hồn*500', 'Man Tượng Thú Hồn*500', 'Nộ Giao Thú Hồn*200',
                    'Diễm Tinh - Băng Toàn*50', 'Đá Hoàng Long*20', 'Đá Thiên Long*20', 'Đá Chân Long*20',
                    'Đan Long Huyết - Thượng*10', 'Đan Long Nguyên - Trân*10',
                    'Phụng Hoàng Tiên Vũ*50', 'Nhật Diệu Linh Châu*50', 'Tham Lang Linh Phách*50', 'Tử Vi Mệnh Hồn*50',
                    'Lưu Quang Tinh Ngấn*50', 'Tinh Diệu Kỳ Thạch*50', 'Quả Nhân Sâm*50',
                    'Linh Dược Công*100', 'Linh Dược Phòng*100', 'Linh Dược HP*100',
                    'Rương Chọn T.Bị Li Vẫn Hồng*5', 'Rương Chọn T.Bị Báo Hạ Hồng*5', 'Rương Chọn T.Bị Toan Nghê Hồng*5',
                    'Rương Chọn T.Bị Bệ Ngạn Hồng*5', 'Rương Chọn T.Bị Tủ Ngưu Hồng*5', 'Rương Chọn T.Bị Bồ Lao Hồng*5',
                    'Rương Chọn T.Bị Bị Hí Hồng*5', 'Rương Chọn T.Bị Tiên Hạc Hồng*5', 'Rương Chọn T.Bị Tiêu Đồ Hồng*5', 'Rương Chọn T.Bị Triều Phong Hồng*5'
                ]
            },
            dia: {
                ruby: 'Thẻ 5000 Ruby*30',
                kcCard: 'Thẻ 50000 KC*30',
                highlights: [
                    { text: 'Hệ Thống Trang Bị Tứ Thánh: Huyền Vũ*1', sheetMatch: { category: 'Tứ Thánh Trang', keyword: 'huyền vũ u minh' } },
                    { text: 'Hệ Thống Thủ Hộ Linh: Long Uy Giảo Thố*1', sheetMatch: { exactName: 'Long Uy Giảo Thố' } },
                    { text: 'Rương TB Thủ Hộ Linh Hồng*30' },
                    { text: 'Rương Chung Yên Thánh Long*20', sheetMatch: { exactName: 'Chung Yên Thánh Long' } },
                    { text: 'Bộ Trang Bị Tinh Thần (12 món)*1' }
                ],
                materials: [
                    'Vé Boss (chọn)*500', 'Thẻ Làm Mới BOSS*800', 'Rượu EXP X3*100',
                    'Đan Động Du Hợi*1', 'Đan Thiên Túc Cẩu*1', 'Đan Nhân Huân Dậu*1', 'Đan Hóa Cang Thân*1',
                    'Đan Quy Nguyên Mùi*1', 'Đan Huyền Môn Mã*1', 'Đan Đạo Cốt Tỵ*1', 'Đan Thái Dĩ Thìn*1',
                    'Đá Đỏ LV10*8', 'Đá Xanh Lv10*8', 'Thần Tinh-Huy Toàn*30', 'Thời Tinh - Không Toàn*30',
                    'Thần Tinh Hỏa*5', 'Cửu U Tổ Hỏa*5', 'Thất Sát Linh Phách*100', 'Linh Phách Phá Quân*100',
                    'Tinh Phách Phi Vũ*150', 'Thiên Chuyển Băng Ti*150', 'Đá Linh Lung*150', 'Kinh Lôi Linh Thiết*150',
                    'Rương Thánh Vật Thượng Cổ*3', 'Mảnh Thánh Vật*5', 'Vật Liệu Dị Hỏa Hiếm*800',
                    'Đá Thánh Trang - Trang Bị*7000', 'Đá Thánh Trang - Tiên Khí*100',
                    'Đá Thần Trang - Trang Bị*100', 'Đá Thần Trang - Trang Sức*200',
                    'Tinh Hoa Tiên Vũ - Cao*300', 'Tinh Hoa Linh Văn - Cao*300', 'Tinh Hoa Hồn Khí - Cao*300', 'Tinh Hoa Thần Thuẫn Cao*300',
                    'Bạo Viên Thú Hồn*500', 'Man Tượng Thú Hồn*500', 'Nộ Giao Thú Hồn*200',
                    'Diễm Tinh - Băng Toàn*100', 'Đá Hoàng Long*20', 'Đá Thiên Long*20',
                    'Đan Long Huyết - Thượng*10', 'Đan Long Nguyên - Trân*10',
                    'Phụng Hoàng Tiên Vũ*50', 'Nhật Diệu Linh Châu*50', 'Tham Lang Linh Phách*100', 'Tử Vi Mệnh Hồn*50',
                    'Lưu Quang Tinh Ngấn*50', 'Tinh Diệu Kỳ Thạch*50', 'Quả Nhân Sâm*50',
                    'Linh Dược Công*100', 'Linh Dược Phòng*100', 'Linh Dược HP*100',
                    'Lệnh Tầm Bảo Thiên Khải*1000', 'Đá Đặc Quyền Lv13*3', 'Đá Đặc Quyền Lv14*3', 'Đá Đặc Quyền Lv15*3',
                    'Tiên Tinh Cầu Vồng*15', 'Thần Tinh Cầu Vồng*5', 'Rương Long Tinh-Trân 1*3'
                ]
            }
        }
    ];
})(window);
