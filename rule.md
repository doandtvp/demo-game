# Quy chuẩn của repo

Đọc file này trước khi sửa bất cứ thứ gì. Thấy code nói khác file này thì sửa một trong hai cho khớp, đừng để lệch.

## 1. Quy trình cho mỗi lần sửa

1. **Trước khi sửa** code đang chạy (không phải thêm tính năng), lưu mốc: `npm run tool -- check/rules save` và `npm run tool -- check/visuals save`.
2. Sửa. Thêm nội dung thì theo bảng ở mục 5.
3. **Sửa xong**, chạy `npm run check` (kiểu, lint, định dạng, code thừa, toàn bộ test). Phải sạch mới được commit.
4. Chạy lại `check/rules` và `check/visuals` không kèm `save`. Chỉ dọn code mà ra khác mốc là đã làm hỏng gì đó: tìm cho ra, đừng lưu mốc mới đè lên.
5. Xóa ngay thứ vừa hết dùng: hàm, file, ảnh, tham số. Không để lại "phòng khi cần", đã có git giữ.
6. Đổi luật chơi, cấu trúc hay lệnh thì sửa luôn `README.md`, `docs/` và file này.

| Vừa sửa                               | Chạy thêm                                                                                                                                                                                                              |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bất kỳ                                | `npm run check`                                                                                                                                                                                                        |
| Luật chơi, quái, bản đồ, nhiệm vụ     | `check/rules`; đo lại bằng `measure/story`, `measure/leaders`, `measure/dungeon`                                                                                                                                       |
| Treo máy, tìm đường, địa hình         | `measure/farm-nests`, `measure/farm`                                                                                                                                                                                   |
| Hình vẽ                               | `check/visuals art`, rồi `view/screenshot` để nhìn tận mắt                                                                                                                                                             |
| Cảnh chơi, hiệu ứng                   | `check/visuals`, `measure/frame-rate`, `measure/memory`                                                                                                                                                                |
| Giao diện, lệnh, gói tin, máy chủ     | `npm run build` rồi `check/online-ui`; `check/browser-story` chạy từng đoạn từ bản lưu cho tới hết truyện, không được báo KẸT; giao diện thì thử đủ các phái; màn điện thoại, bảng, dòng báo thì `check/phone-screens` |
| Màn mở đầu, lưu nhân vật, `solo-site` | `npm run build:solo` rồi `check/solo-site`                                                                                                                                                                             |
| Máy chủ, tần suất gửi                 | `measure/network`, `measure/server-load`                                                                                                                                                                               |

Mọi công cụ chạy bằng `npm run tool -- <tên> [tham số]`. `npm run tool` in danh sách kèm cách dùng.

## 2. Cái gì nằm ở đâu

```
packages/shared/src    luật chơi và nội dung. KHÔNG được biết tới màn hình, trình duyệt hay cơ sở dữ liệu
  core/                kiểu dữ liệu chung, vật lý, số ngẫu nhiên, hẹn giờ
  content/             dữ liệu thuần: phái, tông môn, quái, vật phẩm, nhân vật; maps/ và quests/ mỗi vùng, mỗi chương một file
  character/           nhân vật: chỉ số, cấp, túi đồ, cường hóa, chuyển đổi bản lưu cũ
  quests/              tiến độ nhiệm vụ, hội thoại, treo thưởng, chỉ đường
  world/               một khu: quái, đạn, rơi đồ, bí cảnh; mob-ai/ mỗi kiểu đánh một file
  game/                một người chơi trong khu: đánh, chiêu, đi lại, thiên kiếp, lệnh, sự kiện
  navigation/          tìm đường, tự chạy, treo máy
  network/             gói tin, phím bấm, ảnh chụp trạng thái, nội suy
packages/client/src    hình, tiếng, giao diện
  app/                 nối mọi thứ lại, lưu máy, chạy nền
  art/                 vẽ hình bằng code, không đụng tới Phaser hay giao diện
    drawing/           bút vẽ: Painter là bút mới, PaintedRaster chuyển lệnh của bút cũ (Raster) sang bút mới
    landscape/         cảnh vẽ theo cách mới, maps/ mỗi bản đồ một file; environment/ là cảnh cũ, vẽ lại hết thì xóa
    bakery/            đơn hàng cho xưởng vẽ và luồng phụ
  scene/               Phaser: đưa trạng thái game lên màn hình
  effects/             diễn chiêu thức, số sát thương
  ui/                  giao diện DOM: hud/ panels/ notices/ social/ title/
  audio/ input/ network/ styles/
packages/server/src    máy chủ: accounts/ characters/ database/ http/ hub/ (vào ra, tổ đội) zone/ (một khu)
packages/solo-site/src chạy trên Cloudflare: giữ nhân vật của bản chỉ chơi một mình (npm run build:solo) theo mã riêng
packages/*/test        test; đồ dùng chung nằm ở test/helpers
tools/                 check/ kiểm tra · measure/ đo · view/ xem · in-page/ chạy trong trang · lib/ dùng chung
docs/                  phân tích và kế hoạch
output/                mọi thứ công cụ sinh ra, xóa lúc nào cũng được, không commit
```

**Luật phụ thuộc** (lint canh phần lớn mấy điều này)

- `client`, `server` và `solo-site` dùng `shared` qua `@ctl/shared`, không nhập đường dẫn sâu. `shared` không nhập ngược lại ai. Ba gói kia không nhập của nhau, trừ trong test.
- Trong `client`: `art` không nhập `scene`, `ui`, `effects`. Luật chơi không nằm trong `client`.
- Hằng số hai phía cùng cần (số người tổ đội, sức chứa khu) thì khai một lần trong `shared`, không chép.
- Không tạo file `utils`, `helpers`, `common`, `misc` ở `src`. Hàm dùng chung thì đặt theo việc nó làm: `rng.ts`, `colors.ts`, `terrain.ts`.

## 3. Đặt tên

- Tên trong code bằng **tiếng Anh**, chú thích và chữ hiện trong game bằng **tiếng Việt**.
- Mã nội dung bằng tiếng Việt không dấu, gạch dưới: `lang_vuong`, `truc_lam`, `vu_khi`. File của nó cùng tên, gạch nối: `lang-vuong.ts`. Đã có trong bản lưu thì không đổi.
- File và class CSS: `gạch-nối`. Hàm, biến: `camelCase`. Lớp, kiểu: `PascalCase`. Hằng số cố định của cả file: `UPPER_CASE`.
- Tên nói **nó là gì hoặc làm gì**, đủ hiểu mà không cần mở định nghĩa. Không viết tắt: `character` chứ không `ch`, `classId` chứ không `cls`, `cooldown` chứ không `cd`.
- Cấm tên rỗng nghĩa: `data`, `obj`, `tmp`, `val`, `res`, `item2`, `handle`, `doStuff`, `manager`.
- Hàm bắt đầu bằng động từ (`dropLoot`, `findNpc`), trừ hàm chỉ tính ra một giá trị (`sellValue`, `leaderSpawnOf`). Đúng/sai thì `is…`, `has…`, `can…`. Số đếm `…Count`, danh sách số nhiều. Có đơn vị thì ghi ra: `delayMs`, `INTERVAL_TICKS`.
- Tên ngắn được phép: `x y w h i j`, `dx dy dt vx vy`, `id`, `a b` trong hàm so sánh. Riêng `art/` được dùng ký hiệu hình học ngắn (`t` là tiến độ 0 tới 1, `k` là số thứ tự vòng lặp).

## 4. Viết code

- **Một file một việc.** Trần do lint giữ: file 450 dòng, hàm 80 dòng (hình vẽ: 650 và 170). Chạm trần thì tách theo ý nghĩa, không cắt đôi cho đủ số.
- **Thêm thứ mới là thêm một dòng vào bảng**, không phải thêm một nhánh `if`. Bảng khai kiểu `Record<Mã, …>` để thiếu dòng nào `tsc` báo dòng đó. Bảng `Partial<Record<…>>` thì `tsc` không nhắc: xem mục 5.
- **Kiểu:** không dùng `any`, `@ts-ignore`. `as` chỉ ở ranh giới (gói tin, cơ sở dữ liệu, thư viện), kèm kiểm tra. Hàm chỉ cần vài trường của kiểu có sẵn thì viết `Pick<Item, 'slot' | 'tier'>`, **không** tự chép lại `{ slot: …; classId?: … }`: đổi tên trường xong chỗ chép lại vẫn biên dịch được và sai lặng lẽ. Lỗi này đã xảy ra với tên vũ khí của Pháp Tu.
- **Số lạ thì đặt tên** thành hằng số ở đầu file, trừ số trong hình vẽ và bảng nội dung.
- **Chú thích nói lý do**, không kể lại dòng code. Đầu file một câu nói file này lo việc gì nếu tên chưa đủ rõ. Không để lại code bị chú thích hóa, không ghi nhật ký sửa đổi.
- Không `export default` (trừ công cụ trong `tools/`), không export thứ chỉ dùng trong file.
- Vòng lặp mà thân có thể thêm bớt chính danh sách đang duyệt thì duyệt bản sao: `for (const mob of [...world.mobs])`.
- Thêm thư viện mới phải có lý do rõ và hỏi trước.

**Luật chơi phải lặp lại được**

- Trong `shared`, mọi may rủi đi qua `Rng` của game, không `Math.random()`; thời gian đi theo nhịp mô phỏng, không `Date.now()` hay `setTimeout` (cần ngày giờ thật thì lấy từ `clock`).
- Luật chơi là hàm nhận `Game` hoặc `World`. Muốn báo ra ngoài thì phát sự kiện trong `game-events.ts`; hình, tiếng, thông báo tự nghe. Luật chơi không gọi thẳng giao diện.

**Máy chủ quyết định tất cả**

- Máy khách chỉ gửi phím bấm và lệnh. Mọi thứ nhận từ mạng đều coi là giả: kiểm kiểu, khoảng giá trị, khoảng cách tới nhân vật hay đồ vật.
- Người dùng thấy lỗi qua `UserError` bằng tiếng Việt; lỗi khác thì ghi log, không gửi chi tiết ra ngoài.
- Mật khẩu, khóa, địa chỉ cơ sở dữ liệu lấy từ biến môi trường, không ghi vào code.

## 5. Thêm nội dung mới

Khai mã mới trong `core/types.ts` trước, rồi chạy `npm run typecheck`: những bảng bắt buộc còn thiếu sẽ hiện ra. Cột cuối là chỗ `tsc` **không** nhắc.

| Thêm                | Viết                                                                                                                                                                                                                                                             | Tự nhớ                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quái                | `MobId`; `content/mobs/land-mobs.ts`, `sea-mobs.ts` hoặc `abyss-mobs.ts`; một file trong `art/mobs/` và dòng trong `mob-table.ts`                                                                                                                                | Đặt vào `spawns` của bản đồ. Thêm vào **cuối** `MOBS`. Có khiên thì ghi `shield`: che phía nào, lọt bao nhiêu, hở lúc đang làm gì. Thân chìm dưới đất hay dưới nước thì ghi `below`, `sinksAt` trong hình. Ngã rồi còn bắn mảnh thì ghi `burst`; thứ không có thật thì ghi `illusion` (không thưởng, vẽ ở `illusion-views.ts`), bóng mượn hình trùm khác thì ghi `echoOf`. Màu phủ riêng khai ở `mob-tint.ts`                                                                |
| Kiểu đánh của quái  | `MobAi`; một file trong `world/mob-ai/` và dòng trong `behaviors.ts`                                                                                                                                                                                             | Đòn nào cũng phải báo trước cho người chơi kịp né. Đất còn cháy, còn ngập thêm một lúc thì ghi `linger` ở vùng nguy hiểm. Động tác riêng khai trong `mob-animation.ts`                                                                                                                                                                                                                                                                                                       |
| Thủ lĩnh            | `LEADERS` trong `content/mobs/mobs.ts`; một ổ `leader: true`                                                                                                                                                                                                     | `LEADER_TINTS` trong `mob-views.ts`; đo `measure/leaders`                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Trùm                | Như quái, thêm `boss: true`                                                                                                                                                                                                                                      | `BOSS_CRIES` trong `event-notices.ts`, `ROAR_TINTS` trong `event-effects.ts`. Trùm biết trốn thì thanh máu và bản đồ nhỏ cũng phải giấu nó (`isInDisguise`), nếu không người chơi nhìn góc màn hình là biết                                                                                                                                                                                                                                                                  |
| Bản đồ              | `MapId`; một file trong `content/maps/`, dòng **cuối** `MAPS`, xuất trong `index.ts`                                                                                                                                                                             | `MAP_ORDER`, `MAP_POSITIONS` (bản đồ thế giới), cổng ở bản đồ bên cạnh. Vùng hoang thì thêm vào `WILD_MAPS` của test. Bay được thì ghi `flyFromRealm`, có biển thì `seaLevel`, có cột bọt khí đẩy lên thì gọi `.lift()` lúc dựng (vật lý, tìm đường và hình tự nhận), có sét đánh theo nhịp thì `storm`, có chỗ tối thì `dark` (vòng báo đòn vẫn phải nhìn thấy). Đảo sát nhau trên bản đồ thế giới thì ghi `CROWDED_ISLES`. Xem bằng `view/map-text`, `view/map-image`      |
| Bí cảnh, sân trùm   | `DungeonId`; `content/dungeons.ts`; bản đồ có `rooms` và cửa ghi `roomsToClear`                                                                                                                                                                                  | `PRIVATE_MAPS` trong `maps.ts`; bước nhiệm vụ ghi rõ `map`; test tự kiểm cửa và người giữ cửa. Phòng không chỉ để dọn quái: `goalX` là phải bay qua, `wardX` là phải giữ đèn. Trận chỉ một mình thì ghi `isSolo`, chỉ mở trong một đoạn truyện thì `closesAt`, có luật khó đoán thì `advice` để có người mách sau vài lần ngã. Trùm đổi được cảnh giữa trận bằng `changeScenery`. Đo bằng `measure/dungeon`, xem bằng `view/boss-moves`; thêm cảnh vào `tools/lib/scenes.ts` |
| Cảnh giới           | `REALMS` trong `progression.ts`; một dòng `content/tribulations.ts` cho lần độ kiếp rời cảnh giới trước                                                                                                                                                          | Kiểu giáng sét mới thì thêm vào `STRIKES` trong `game/tribulation-strikes.ts`. Cấp cao nhất là `topLevel` của cảnh giới cuối                                                                                                                                                                                                                                                                                                                                                 |
| Kiểu cảnh (`theme`) | `map-types.ts`, `palettes.ts`, `far-scenery.ts`, `ground-texture.ts`, `land-decorations.ts`                                                                                                                                                                      | `MOODS` trong `audio/music.ts`. Cảnh ven biển thêm vào `isSeaside` (`palettes.ts`), đồ trang trí ở `seaside.ts`; cảnh dưới đáy biển ở `abyss-horizon.ts` và `abyss-decor.ts`                                                                                                                                                                                                                                                                                                 |
| Nhân vật truyện     | `NpcId`; `content/npcs/land-npcs.ts` hoặc `sea-npcs.ts`; một file trong `art/characters/npcs/` và dòng trong `npc-atlas.ts`                                                                                                                                      | Đặt vào `npcs` của bản đồ; câu thường ngày đổi theo chương, mốc đầu là `q1`. Người rèn thêm vào `FORGES` (`quest-guide.ts`), người bán đan thêm vào `potionSellers` (`quest-progress.ts`). Một người giữ nhiều việc thì hộp thoại hiện đủ, theo thứ tự ở `game/npc-services.ts`                                                                                                                                                                                              |
| Chương nhiệm vụ     | Một file trong `content/quests/`, nối vào `CHAPTERS` và `QUESTS`, xuất trong `index.ts`                                                                                                                                                                          | Mã liên tục `q37`, `q38`…; chỉ thêm vào cuối; `SKILL_UNLOCKED_BY_QUEST` nếu mở bản lĩnh                                                                                                                                                                                                                                                                                                                                                                                      |
| Chiêu               | `CLASSES`; cách đánh trong `game/skills/`, mỗi phái một file                                                                                                                                                                                                     | Thế người `*-moves.ts`, diễn trong `effects/casts/` mỗi phái một file, biểu tượng `art/icons/`, tiếng `SKILL_SOUNDS`, lúc nào máy nên dùng `CAST_RULES` trong `skill-choice.ts`                                                                                                                                                                                                                                                                                              |
| Phái                | `ClassId`; một file trong `content/classes/` và một file trong `game/skills/`; `WEAPON_NAMES`, `CLASS_LOOKS`, `CLASS_MANNERS`, `CLASS_MOVES`, `CLASS_EFFECTS`, `CLASS_WOUNDS`, `CLASS_FOOTSTEPS`, `CLASS_BUILDERS`, `CAST_STYLES`, `SKILL_ICONS`, `SWING_SOUNDS` | Không viết `classId === …` trong code: khác nhau chỗ nào thì thêm một cột vào bảng (như `charge`, `farDamage`, `slam`). Mỗi chiêu mới làm theo dòng trên; thêm cảnh vào `tools/lib/scenes.ts`                                                                                                                                                                                                                                                                                |
| Vũ khí              | `WeaponKind`; một file trong `art/characters/weapons/` và dòng trong `WEAPON_ART`                                                                                                                                                                                | Cầm khác kiếm và trượng thì thêm một cách cầm trong `grips.ts`; mỗi tay một chiếc thì ghi `isPaired`, có xích thì ghi `chainReach`. Biểu tượng trong túi vẽ lại từ chính hình này, chỉ cần một dòng `PLACEMENTS` trong `weapon-icon.ts`                                                                                                                                                                                                                                      |
| Cơ quan (`Device`)  | `DeviceKind` và `DEVICE_DEFS` trong `world/devices.ts`; đồ vật cùng tên trong `props` của bản đồ                                                                                                                                                                 | Ai bấm thì cả khu cùng thấy, nên nó nằm trong ảnh chụp. Dạy bot và máy treo cách dùng ở `navigation/device-use.ts`. Món cầm trên tay thì khai trong `game/carrying.ts` và `scene/held-item.ts`                                                                                                                                                                                                                                                                               |
| Loại đạn            | `Shot['kind']` trong `world/entities.ts`                                                                                                                                                                                                                         | `SHOT_LOOKS`; tăng `PROTOCOL_VERSION`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Khống chế quái      | `HoldKind` trong `world/entities.ts`; gọi `holdMob`, `tauntMob` trong `world/control.ts`                                                                                                                                                                         | `RESTRAINT_LOOKS` trong `mob-restraint.ts`. Trùm không bị giữ mà giảm thủ                                                                                                                                                                                                                                                                                                                                                                                                    |
| Tông môn            | `SectId`; `SECTS` (tên và sư tôn); hình sư tôn trong `npc-atlas.ts`                                                                                                                                                                                              | Đặt sư tôn vào `npcs` của bản đồ, kèm `sect`                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Sự kiện             | `GameEvent` trong `game-events.ts`                                                                                                                                                                                                                               | `EVENT_EFFECTS` (hình), `EVENT_SOUNDS` (tiếng), `EVENT_NOTICES` (chữ)                                                                                                                                                                                                                                                                                                                                                                                                        |
| Hiệu ứng hình       | Hàm trong `art/effects/`, một dòng trong `effect-library.ts`                                                                                                                                                                                                     | Gọi qua `effectTexture()`, không ghép chuỗi tên hình                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Bảng giao diện      | `PanelId`; lớp kế thừa `Panel` trong `ui/panels/`, dòng trong `panels.ts` và `panel-frame.ts`                                                                                                                                                                    | Nút mở, phím tắt, CSS trong `styles/panels.css`                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Lệnh của người chơi | `Commands` và `HANDLERS` trong `game/commands.ts`                                                                                                                                                                                                                | Kiểm tham số và khoảng cách ngay trong `HANDLERS`; thêm vào `check/online-ui`                                                                                                                                                                                                                                                                                                                                                                                                |
| Tin nhắn mạng       | `messages.ts`                                                                                                                                                                                                                                                    | Tăng `PROTOCOL_VERSION`                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Bản đồ:** ổ quái đứng trên nền liền, cách vách đủ thân con quái; không để khe hẹp giữa hai vách; chỗ nào cũng phải quay về được cổng. Nới bản đồ thì dàn lại bục và ổ quái, không chỉ kéo dài đất. Test tự kiểm mấy điều này.

**Chỉ số quái, tỉ lệ rơi, exp:** không chỉnh theo cảm giác. Đo trước, đo sau, ghi số vào `docs/`.

## 6. Dữ liệu đã lưu và gói tin

- Đổi tên, xóa hay đổi nghĩa một trường của `Character` hoặc `Item`: tăng `SAVE_VERSION`, thêm một bước **cuối** trong `character/save-migration.ts` và test bằng một bản lưu cũ thật. Trường mới thêm cũng phải có giá trị cho bản lưu cũ. Chỉ `save-migration.ts` được biết tới tên cũ.
- Đổi nội dung gói tin hoặc thứ tự `MAPS`, `MOBS`, danh sách loại đạn: tăng `PROTOCOL_VERSION`. Mỗi lần phát hành tăng một lần là đủ.
- `database/migrations.ts` chỉ thêm vào cuối, không sửa bước đã phát hành.
- Bản lưu trên mạng của trang chơi một mình: đừng đổi khóa `ctl-cloud-*`, `ctl-device` trong trình duyệt hay cột của bảng `saves`, người chơi sẽ mất mã riêng. Luật chọn bản khi đổi máy nằm ở `chooseSave` (`network/cloud-saves.ts`).
- Xóa thư mục `output/story-saves` khi cấu trúc nhân vật hoặc cốt truyện đổi, công cụ sẽ tự tạo lại.

## 7. Hình vẽ và giao diện

- Mọi hình do code vẽ, không thêm file ảnh. Phong cách: điểm ảnh vẽ tay, viền mực, màu mỗi vùng lấy từ `palettes.ts`.
- Giao diện: khung gỗ, giấy, nút vẽ tay; ưu tiên **biểu tượng, ít chữ**. Tránh thẻ bo góc, chuyển màu, bóng mờ kiểu trang web, emoji.
- `ui/skin.ts` (bảng, nút) và `ui/hud-skin.ts` (màn chơi) vẽ, CSS chỉ xếp chỗ và chuyển động. Mỗi vùng giao diện một file CSS; thứ tự trong `index.css` có ý nghĩa.
- Bảng nào cũng phải dùng được bằng bàn phím, chuột và ngón tay, và vừa màn hình 390 × 844, 844 × 390.
- Vẽ bản đồ có hạt giống cố định: thêm bớt một lần gọi số ngẫu nhiên ở giữa là đổi hết cảnh phía sau. Chi tiết mới thì vẽ sau cùng.
- Trong `BodyPainter.paint` và các hàm vẽ quái, thứ tự gọi là thứ tự lớp trước sau.
- Hình tĩnh của giao diện đi qua `cachedImage()`. Vẽ mỗi khung hình thì không cấp phát mới; giữ khung hình dưới 17 ms ở `measure/frame-rate`.

- **Hình mới vẽ bằng `Painter`:** 2 điểm ảnh cho một đơn vị game, bảy sắc độ mỗi chất liệu (`tones`), vẽ xong mỗi bộ phận thì gọi `endPart`. Đừng viết thêm hình bằng `Raster` hay `PixelCanvas`.
- **Mười luật hình ảnh** ở mục 2 của `docs/06-ke-hoach-dai-tu-hinh-anh.md` là bắt buộc.
- **Hình vẽ ở luồng phụ:** thêm loại hình nặng thì thêm một dòng vào `BakeOrder` trong `art/bakery/orders.ts`, rồi đặt qua `TextureOrders`. Mã trong `art/` không được dùng `document` hay `window`; tạo tấm vẽ bằng `createCanvas`.
- **Hiệu ứng mới** nét gấp đôi: `createPixelAnimation` cho ánh sáng, `createSolidAnimation` khi có thêm vật đặc. Thứ chỉ bay, rơi, dạt thì vẽ một khung rồi đẩy bằng `vx`, `vy`; đừng vẽ chuyển động thành nhiều khung. Muốn nhuốm màu bằng `tint` thì tô bằng `NEUTRAL_STOPS`.
- **Chiêu lớn** gọi `dim`, `kick`, `pressGrass` trong `SpellStage`; phái nào có dấu mở chiêu riêng thì ghi `sign` trong bảng `casts/`.
- **Vẽ lại một người trong truyện:** thêm `style` (kiểu tóc, nét mặt, món tự vẽ, xem `person/person-style.ts`) và `greet` (thế chào khách) vào file của người ấy. Người chơi và người trong truyện dùng chung `PersonPainter`.
- **Vẽ lại một loài quái:** đổi `draw` hoặc `rig` thành `paint` trong file của nó, vẽ theo cỡ con thường; tinh anh, thủ lĩnh tự phóng to. Đồ vật bấm được thì chuyển sang `landscape/painted-props.ts`, con vật để ngắm ở `landscape/critters.ts`.
- **Hạt sáng, tia lửa** vẽ cùng hình bằng `Painter` thì dùng `mote`, không thì bị viền mực bao quanh.
- **Hình chiêu của riêng một phái** khai trong `CLASS_BUILDERS` (`effect-library.ts`) để chỉ tải khi có người của phái ấy. Phái khác hay quái cũng dùng thì để ở `LATE_BUILDERS`.
- **Vũ khí to** thì xem lại thế nghỉ và thế thủ ở bậc cao nhất: không được che mặt.
- **Cảnh giới mới** thì thêm một cảnh đột phá vào `BREAKTHROUGHS` trong `effects/milestones.ts`.
- **Vẽ lại một bản đồ:** một file trong `art/landscape/maps/`, một dòng trong `map-landscapes.ts`. Bậc nhảy nào cũng phải có đồ vật đỡ (mái nhà, cành cây, giàn phơi), khóa của mỗi hình là duy nhất trong bản đồ. Xem bằng `view/place`.

## 8. Test

- Luật mới thì có test trong `shared/test`; sửa lỗi thì viết test bắt được lỗi đó trước.
- Tên test là một câu tiếng Việt nói điều phải đúng: `'qua mốc +4 rồi thì không tụt dưới mốc'`.
- Test không phụ thuộc giờ máy hay may rủi: dùng hạt giống cố định.
- Bot chơi hết cốt truyện nằm trong `npm test`. Bot kẹt nghĩa là người chơi cũng có thể kẹt: sửa game, đừng nới bot.

## 9. Git

- **`master` là bản người chơi đang dùng.** Đẩy lên là trang tự cập nhật ngay. Chỉ gộp vào và đẩy `master` khi chủ repo yêu cầu, mỗi lần một lời yêu cầu riêng.
- **`develop` là nơi phát triển.** Việc mới nào cũng tách nhánh từ `develop`, xong thì gộp về `develop`. Không tách nhánh từ `master`, không commit thẳng lên `master`.
- Cả hai nhánh lúc nào cũng phải chạy được: `npm run check` sạch mới gộp.
- Mỗi commit một ý. Dọn code và đổi luật chơi để ở hai commit khác nhau.
- Tiêu đề commit bằng tiếng Việt, nói kết quả: `Treo máy tới được quái trên bục cao`.
- Không commit `output/`, `dist/`, `.env`, dữ liệu máy chủ, ảnh chụp màn hình.
