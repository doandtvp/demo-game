import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import type { Joints } from '../skeleton';
import { breatheIdle, NPC_POSE, npcLook } from './npc-kit';
import type { NpcArt } from './npc-kit';

const PLATE = ramp('#34486c', '#6484ac', '#b4d0e8');
/** Miếng che vai sáng hơn giáp ngực để không dính vào nhau. */
const PAULDRON = ramp('#4c6890', '#8cb0d4', '#e0f2fc');
const HAIR = ramp('#141c30', '#2c3e64', '#6484ac');
const BRONZE = ramp('#5c5c58', '#9c9880', '#dcd4a8');

/** Người trong mảnh trời: giáp trụ đời cũ, tóc buộc cao, cả người ám màu trời vì nhìn qua mặt gương. */
export const thanhChu: NpcArt = {
  clip: {
    // một tay áp lên mặt gương, rất lâu mới ngoảnh đi một lần
    pose: t =>
      breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 0.1 + sinTurn(t) * 0.03,
          forearm: -0.7,
          backUpperArm: 2.1,
          backForearm: 1.9,
          lean: 0.05,
          headX: t > 0.62 && t < 0.82 ? -1 : 0.3,
        },
        t,
        0.5,
      ),
    wind: t => [-150 - 80 * sinTurn(t * 2), 0],
  },
  look: npcLook(ramp('#24324c', '#3e587c', '#7c9cbc'), HAIR, BRONZE, {
    skin: ramp('#8c9cac', '#c8d4d8', '#f0fafc'),
    pants: ramp('#1c2840', '#324868', '#5c7898'),
    boot: ramp('#1c2438', '#38485c', '#64809c'),
    collar: rgb('#dcecf4'),
    eye: rgb('#16203c'),
    loose: 0.8,
    wide: 1.2,
    behind: drawPonytail,
    face: drawOldArmour,
    front: drawShoulderGuard,
  }),
};

/** Đuôi tóc buộc cao, hất ra sau như đang có gió trời. */
function drawPonytail(raster: Raster, { head }: Joints, progress: number) {
  const { x, y } = head;
  const sway = sinTurn(progress * 2) * 1.6;
  raster
    .beginPart()
    .capsule(x - 3, y - 9, 2.4, x - 9, y - 7.4 + sway * 0.4, 2.6, HAIR)
    .capsule(x - 9, y - 7.4 + sway * 0.4, 2.6, x - 14, y - 1 + sway, 1.8, HAIR)
    .capsule(x - 14, y - 1 + sway, 1.8, x - 15.4, y + 5 + sway, 0.7, HAIR);
}
/** Giáp lá xếp trước ngực, ba hàng, mỗi hàng khâu một đường chỉ đồng. */
function drawOldArmour(raster: Raster, { chest, hip, head }: Joints) {
  raster
    .beginPart()
    .polygon(
      [chest.x - 4.2, chest.y + 0.8, chest.x + 4.8, chest.y + 0.8, hip.x + 4.6, hip.y - 1.6, hip.x - 4.4, hip.y - 1.6],
      PLATE,
      1.6,
    );
  for (const row of [0, 1, 2]) {
    const y = chest.y + 2.4 + row * 2.4;
    raster.line(chest.x - 4.6, y, chest.x + 4.8, y, BRONZE[1]);
    for (let plate = -1; plate <= 1; plate++) {
      raster.dot(chest.x + plate * 3, y + 1.2, PLATE[0]);
    }
  }
  // dây buộc tóc cao và băng trán
  raster.line(head.x - 6, head.y - 3, head.x + 5, head.y - 3.8, BRONZE[1]).dot(head.x + 3, head.y - 3.8, BRONZE[2]);
}
function drawShoulderGuard(raster: Raster, { chest }: Joints) {
  const { x, y } = chest;
  raster
    .beginPart()
    .polygon([x - 5.4, y + 0.6, x - 1, y - 0.6, x + 2.4, y + 0.8, x + 2, y + 4.6, x - 4.8, y + 5], PAULDRON, 1.4)
    .line(x - 4.6, y + 2.6, x + 1.8, y + 2.4, BRONZE[1])
    .line(x - 4.4, y + 5, x + 1.8, y + 4.6, BRONZE[1]);
}
