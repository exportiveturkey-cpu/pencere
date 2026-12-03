import { Unit, ProfileSystem, WindowNode } from '../types';

const DXF_HEADER = `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1024\n0\nENDSEC\n`;

const createDxfTables = (): string => {
  let tables = `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n5\n`;
  const addLayer = (name: string, color: number) => {
    tables += `0\nLAYER\n2\n${name}\n70\n0\n62\n${color}\n6\nCONTINUOUS\n0\n`;
  };
  addLayer('FRAME', 7);   // White
  addLayer('SASH', 4);    // Cyan
  addLayer('GLASS', 5);   // Blue
  addLayer('OPENING', 1); // Red
  addLayer('DIM', 2);     // Yellow
  tables += `0\nENDTAB\n0\nENDSEC\n`;
  return tables;
};

const drawRect = (x: number, y: number, w: number, h: number, layer: string): string => {
  return (
    `0\nLWPOLYLINE\n8\n${layer}\n90\n4\n70\n1\n` +
    `10\n${x}\n20\n${-y}\n` +
    `10\n${x + w}\n20\n${-y}\n` +
    `10\n${x + w}\n20\n${-(y + h)}\n` +
    `10\n${x}\n20\n${-(y + h)}\n`
  );
};

const drawText = (x: number, y: number, text: string, height: number, layer: string): string => {
  return (
    `0\nTEXT\n8\n${layer}\n` +
    `10\n${x}\n20\n${-y}\n30\n0\n` +
    `40\n${height}\n1\n${text}\n` +
    `72\n4\n11\n${x}\n21\n${-y}\n31\n0\n`
  );
};

const buildUnitEntities = (
  unit: Unit,
  system: ProfileSystem,
  offsetX = 0,
  offsetY = 0
): string => {
  if (!unit || unit.width <= 0 || unit.height <= 0) return '';

  let dxf = '';
  const config = system.correctionConfig || {
    sashOverlap: 6,
    glassClearance: 4,
    mullionCorrection: 0,
    frameCornerWelding: 0
  };

  const traverse = (node: WindowNode, x: number, y: number, w: number, h: number) => {
    const frameW = system.frameWidth;

    if (node.type === 'container' && node.children && node.children.length === 2 && node.splitRatio) {
      const isVert = node.direction === 'vertical';
      const avail = isVert ? w - frameW : h - frameW;
      const s1 = avail * node.splitRatio[0];
      const s2 = avail * node.splitRatio[1];

      const mx = isVert ? x + s1 : x;
      const my = isVert ? y : y + s1;
      const mw = isVert ? frameW : w;
      const mh = isVert ? h : frameW;

      dxf += drawRect(mx, my, mw, mh, 'FRAME');

      traverse(node.children[0], x, y, isVert ? s1 : w, isVert ? h : s1);
      traverse(
        node.children[1],
        isVert ? x + s1 + frameW : x,
        isVert ? y : y + s1 + frameW,
        isVert ? s2 : w,
        isVert ? h : s2
      );
    } else {
      if (node.type === 'void') {
        dxf += `0\nLINE\n8\nOPENING\n10\n${x}\n20\n${-y}\n11\n${x + w}\n21\n${-(y + h)}\n`;
        dxf += `0\nLINE\n8\nOPENING\n10\n${x + w}\n20\n${-y}\n11\n${x}\n21\n${-(y + h)}\n`;
        dxf += drawText(x + w / 2, y + h / 2, 'BOSLUK (VOID)', 25, 'OPENING');
        return;
      }

      const isOpening = node.openingType && node.openingType !== 'fixed';
      const sashProfileW = 55;

      const daylightX = x + frameW;
      const daylightY = y + frameW;
      const daylightW = Math.max(0, w - 2 * frameW);
      const daylightH = Math.max(0, h - 2 * frameW);

      if (isOpening) {
        const sashOuterX = daylightX - config.sashOverlap;
        const sashOuterY = daylightY - config.sashOverlap;
        const sashOuterW = daylightW + 2 * config.sashOverlap;
        const sashOuterH = daylightH + 2 * config.sashOverlap;

        dxf += drawRect(sashOuterX, sashOuterY, sashOuterW, sashOuterH, 'SASH');

        const glassX = sashOuterX + sashProfileW + config.glassClearance;
        const glassY = sashOuterY + sashProfileW + config.glassClearance;
        const glassW = Math.max(0, sashOuterW - 2 * (sashProfileW + config.glassClearance));
        const glassH = Math.max(0, sashOuterH - 2 * (sashProfileW + config.glassClearance));

        if (glassW > 0 && glassH > 0) {
          dxf += drawRect(glassX, glassY, glassW, glassH, 'GLASS');
        }
      } else {
        const glassX = daylightX + config.glassClearance;
        const glassY = daylightY + config.glassClearance;
        const glassW = Math.max(0, daylightW - 2 * config.glassClearance);
        const glassH = Math.max(0, daylightH - 2 * config.glassClearance);

        if (glassW > 0 && glassH > 0) {
          dxf += drawRect(glassX, glassY, glassW, glassH, 'GLASS');
        }
      }
    }
  };

  const fw = system.frameWidth;
  const w = unit.width;
  const h = unit.height;

  if (unit.shape === 'triangle') {
    const x1 = offsetX;
    const y1 = offsetY + h;
    const x2 = offsetX + w / 2;
    const y2 = offsetY;
    const x3 = offsetX + w;
    const y3 = offsetY + h;

    dxf +=
      `0\nLWPOLYLINE\n8\nFRAME\n90\n3\n70\n1\n` +
      `10\n${x1}\n20\n${-y1}\n` +
      `10\n${x2}\n20\n${-y2}\n` +
      `10\n${x3}\n20\n${-y3}\n`;

    const halfW = w / 2;
    const sideLen = Math.sqrt(halfW * halfW + h * h);
    const topOffsetY = fw * (sideLen / halfW);

    const ix1 = offsetX + fw;
    const iy1 = offsetY + h - fw;
    const ix2 = offsetX + w / 2;
    const iy2 = offsetY + topOffsetY;
    const ix3 = offsetX + w - fw;
    const iy3 = offsetY + h - fw;

    dxf +=
      `0\nLWPOLYLINE\n8\nFRAME\n90\n3\n70\n1\n` +
      `10\n${ix1}\n20\n${-iy1}\n` +
      `10\n${ix2}\n20\n${-iy2}\n` +
      `10\n${ix3}\n20\n${-iy3}\n`;
  } else if (unit.shape === 'arch') {
    const archH = unit.archHeight || w / 2;
    const legH = h - archH;
    const bulge = Math.abs(archH - w / 2) < 1 ? 1 : 0.414;

    dxf +=
      `0\nLWPOLYLINE\n8\nFRAME\n90\n4\n70\n1\n` +
      `10\n${offsetX}\n20\n${-(offsetY + h)}\n` +
      `10\n${offsetX}\n20\n${-(offsetY + h - legH)}\n` +
      `42\n${bulge}\n` +
      `10\n${offsetX + w}\n20\n${-(offsetY + h - legH)}\n` +
      `10\n${offsetX + w}\n20\n${-(offsetY + h)}\n`;

    const innerLegH = legH - fw;
    dxf +=
      `0\nLWPOLYLINE\n8\nFRAME\n90\n4\n70\n1\n` +
      `10\n${offsetX + fw}\n20\n${-(offsetY + h - fw)}\n` +
      `10\n${offsetX + fw}\n20\n${-(offsetY + h - innerLegH - fw)}\n` +
      `42\n${bulge}\n` +
      `10\n${offsetX + w - fw}\n20\n${-(offsetY + h - innerLegH - fw)}\n` +
      `10\n${offsetX + w - fw}\n20\n${-(offsetY + h - fw)}\n`;
  } else {
    dxf += drawRect(offsetX, offsetY, w, h, 'FRAME');
    dxf += drawRect(offsetX + fw, offsetY + fw, Math.max(0, w - 2 * fw), Math.max(0, h - 2 * fw), 'FRAME');
  }

  traverse(unit.rootNode, offsetX, offsetY, w, h);

  const dimTextH = Math.max(20, Math.min(w, h) / 25);
  dxf += drawText(offsetX + w / 2, offsetY - 100, `${w} mm`, dimTextH, 'DIM');
  dxf += drawText(offsetX - 100, offsetY + h / 2, `${h} mm`, dimTextH, 'DIM');

  const qtySuffix = unit.quantity > 1 ? ` (x${unit.quantity})` : '';
  dxf += drawText(offsetX + w / 2, offsetY + h + 150, `${unit.name}${qtySuffix} - ${system.name}`, dimTextH, 'DIM');

  return dxf;
};

/**
 * Generates a DXF R2010 file for a single unit.
 */
export const generateDXF = (unit: Unit, system: ProfileSystem): string => {
  let dxf = DXF_HEADER + createDxfTables() + `0\nSECTION\n2\nENTITIES\n`;
  dxf += buildUnitEntities(unit, system, 0, 0);
  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
};

/**
 * Generates a single combined DXF R2010 file containing all project units arranged cleanly side-by-side.
 */
export const generateProjectDXF = (
  units: Unit[],
  systems: ProfileSystem[],
  resolveSystem?: (unit: Unit) => ProfileSystem
): string => {
  let dxf = DXF_HEADER + createDxfTables() + `0\nSECTION\n2\nENTITIES\n`;
  let cursorX = 0;
  const SPACING_MM = 600;

  units.forEach((unit) => {
    if (!unit || unit.width <= 0 || unit.height <= 0) return;
    const system = resolveSystem
      ? resolveSystem(unit)
      : systems.find((s) => s.id === unit.system) || systems[0];
    if (!system) return;

    dxf += buildUnitEntities(unit, system, cursorX, 0);
    cursorX += unit.width + SPACING_MM;
  });

  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
};
