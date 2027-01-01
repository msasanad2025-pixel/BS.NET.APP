import React from 'react';
import type {
  CardDesignSettings,
  MovableElementKey,
  PackageItem,
  VoucherCard as VoucherCardData,
  VoucherType,
} from '../types/app';
import { BUILT_IN_TEMPLATES } from '../constants/templates';
import {
  getPackageDataLabel,
  getPackageDaysLabel,
  getPackageHoursLabel,
  getPackagePriceLabel,
} from '../utils/generator';

interface VoucherCardProps {
  card: VoucherCardData;
  pkg: PackageItem;
  design: CardDesignSettings;
  voucherType: VoucherType;
  customImageUrl?: string;
  /** Preview mode scales typography up for the large single-card designer canvas */
  mode?: 'print' | 'preview';
  /** Active element highlighted in preview mode */
  selectedElement?: MovableElementKey | null;
  /** Drag handler triggered when user presses any movable element in preview mode */
  onElementPointerDown?: (key: MovableElementKey, e: React.PointerEvent<HTMLDivElement>) => void;
  isDragging?: boolean;
}

export const VoucherCard: React.FC<VoucherCardProps> = ({
  card,
  pkg,
  design,
  voucherType,
  customImageUrl,
  mode = 'print',
  selectedElement = null,
  onElementPointerDown,
  isDragging = false,
}) => {
  const ecoPrint = Boolean(design.ecoPrintMode);
  const isCustom = !ecoPrint && design.templateId.startsWith('custom:') && Boolean(customImageUrl);
  const builtIn =
    BUILT_IN_TEMPLATES.find((t) => t.id === design.templateId) || BUILT_IN_TEMPLATES[0];

  const bgFit = design.bgFit ?? (isCustom ? 'fill' : 'cover');
  const bgWidthPct = Math.max(50, Math.min(150, design.bgWidthPct ?? 100));
  const bgHeightPct = Math.max(50, Math.min(150, design.bgHeightPct ?? 100));
  const bgTopPct = Math.max(-25, Math.min(25, design.bgTopPct ?? 0));
  const bgBottomPct = Math.max(-25, Math.min(25, design.bgBottomPct ?? 0));

  const isPreview = mode === 'preview';
  const interactive = isPreview && Boolean(onElementPointerDown);
  const scaleFactor = isPreview ? 1.95 : 1;

  const isBarPattern =
    !ecoPrint &&
    !isCustom &&
    (builtIn.pattern === 'blue-bar' ||
      builtIn.pattern === 'emerald' ||
      builtIn.pattern === 'gold');
  const isGeometric = !ecoPrint && !isCustom && builtIn.pattern === 'geometric';
  const isDark = !ecoPrint && !isCustom && builtIn.pattern === 'dark';

  const isLightHex = (hex: string): boolean => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 185;
  };
  const resolvedCodeColor = ecoPrint && isLightHex(design.codeColor) ? '#0F172A' : design.codeColor;
  const resolvedAccent = ecoPrint && isLightHex(design.accentColor) ? '#0F172A' : design.accentColor;
  const resolvedBg = ecoPrint ? '#FFFFFF' : design.bgColor;
  const resolvedText = ecoPrint ? '#0F172A' : design.textColor;

  const customDays = (design.customDaysText ?? '').trim();
  const customHours = (design.customHoursText ?? '').trim();
  const customData = (design.customDataText ?? '').trim();
  const customPrice = (design.customPriceText ?? '').trim();

  const daysText = design.showDays
    ? customDays || getPackageDaysLabel(pkg)
    : '';
  const hoursText = design.showHours
    ? customHours || getPackageHoursLabel(pkg)
    : '';
  const dataText = design.showData
    ? customData || getPackageDataLabel(pkg)
    : '';
  const networkText = design.showNetworkName
    ? design.networkName.trim() || (isCustom ? '' : pkg.profile)
    : '';
  const priceText = design.showPrice
    ? customPrice || getPackagePriceLabel(pkg)
    : '';
  const phoneText = design.showSupportPhone ? design.supportPhone.trim() : '';

  const getOutlineStyle = (key: MovableElementKey) => {
    if (!interactive) return undefined;
    if (selectedElement === key) {
      return isDragging
        ? '1.5px dashed #0B6E7D'
        : '1.5px dashed rgba(11,110,125,0.85)';
    }
    return '1px dashed transparent';
  };

  const getSelectedBg = (key: MovableElementKey) => {
    if (!interactive || selectedElement !== key) return 'transparent';
    return isCustom ? 'rgba(255,255,255,0.22)' : 'rgba(11,110,125,0.08)';
  };

  const customShadow = isCustom ? '0 1px 2px rgba(0,0,0,0.45)' : 'none';

  // Automatic readable ink for header elements placed inside top colored bar
  const colorForY = (yPct: number, isPrice = false) => {
    if (ecoPrint) return isPrice ? resolvedAccent : '#0F172A';
    if (isCustom) return design.textColor;
    if (isBarPattern && yPct <= 24) return '#FFFFFF';
    if (isPrice && !isBarPattern) return design.accentColor;
    return design.textColor;
  };

  const codeFontPt = Math.max(4, Math.min(24, design.codeFontSize));
  const codeFontCss = `${(codeFontPt * scaleFactor).toFixed(2)}pt`;
  const labelFontCss = `${(Math.max(3, codeFontPt * 0.48) * scaleFactor).toFixed(2)}pt`;

  const makeHandler = (key: MovableElementKey) =>
    interactive && onElementPointerDown
      ? (e: React.PointerEvent<HTMLDivElement>) => onElementPointerDown(key, e)
      : undefined;

  /**
   * حاوية توسيط ثابتة بدون transform: translate(-50%, -50%)
   * تضمن تطابق مكان العنصر بين المعاينة وملف PDF على الجوال بنسبة 100%
   */
  const renderPositionedElement = (
    key: MovableElementKey,
    x: number,
    y: number,
    content: React.ReactNode,
    extraTextStyle: React.CSSProperties = {},
    dir?: 'ltr' | 'rtl' | 'auto'
  ) => {
    const zIdx = key === 'code' ? (selectedElement === 'code' ? 22 : 12) : selectedElement === key ? 20 : 10;

    return (
      <div
        style={{
          position: 'absolute',
          left: `${x * 2 - 100}%`,
          width: '200%',
          top: `${y * 2 - 100}%`,
          height: '200%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: zIdx,
        }}
      >
        <div
          onPointerDown={makeHandler(key)}
          dir={dir}
          style={{
            pointerEvents: interactive ? 'auto' : 'none',
            cursor: interactive ? (isDragging && selectedElement === key ? 'grabbing' : 'grab') : 'default',
            touchAction: interactive ? 'none' : 'auto',
            userSelect: 'none',
            padding: interactive ? '2px 5px' : '0',
            borderRadius: interactive ? '5px' : '0',
            border: getOutlineStyle(key),
            backgroundColor: getSelectedBg(key),
            whiteSpace: 'pre-line',
            textAlign: 'center',
            lineHeight: 1.15,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...extraTextStyle,
          }}
        >
          {content}
        </div>
      </div>
    );
  };

  return (
    <div
      className={
        isCustom
          ? 'bs-voucher-cell bs-voucher-cell-custom w-full h-full'
          : 'bs-voucher-cell w-full h-full'
      }
      style={{
        position: 'relative',
        backgroundColor: isCustom ? 'transparent' : resolvedBg,
        color: resolvedText,
        border: ecoPrint
          ? `${isPreview ? '1.5px' : '0.28mm'} solid ${resolvedAccent}`
          : isCustom
            ? 'none'
            : isGeometric
              ? `${isPreview ? '2px' : '0.45mm'} solid ${design.accentColor}`
              : `${isPreview ? '1px' : '0.25mm'} solid ${
                  isDark ? 'rgba(255,255,255,0.16)' : design.accentColor
                }`,
        borderRadius: isCustom ? '0' : isPreview ? '10px' : '1.2mm',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* Background image when custom design from phone is selected (html2canvas-safe) */}
      {isCustom && customImageUrl && (
        <div
          style={{
            position: 'absolute',
            top: `${bgTopPct}%`,
            bottom: `${bgBottomPct}%`,
            left: 0,
            right: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          {bgFit === 'fill' ? (
            <img
              src={customImageUrl}
              alt="تصميم الكرت"
              crossOrigin="anonymous"
              draggable={false}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: `${bgWidthPct}%`,
                height: `${bgHeightPct}%`,
                maxWidth: 'none',
                maxHeight: 'none',
                display: 'block',
                pointerEvents: 'none',
              }}
            />
          ) : (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: `${bgWidthPct}%`,
                height: `${bgHeightPct}%`,
                backgroundImage: `url("${customImageUrl}")`,
                backgroundSize: bgFit,
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                pointerEvents: 'none',
              }}
            />
          )}
        </div>
      )}

      {/* Built-in template structural accents (adjustable width/height/top/bottom) */}
      {!isCustom && (
        <div
          style={{
            position: 'absolute',
            top: `${bgTopPct}%`,
            bottom: `${bgBottomPct}%`,
            left: 0,
            right: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: `${bgWidthPct}%`,
              height: `${bgHeightPct}%`,
              flexShrink: 0,
            }}
          >
            {isGeometric && (
              <div
                style={{
                  position: 'absolute',
                  inset: isPreview ? '4px' : '0.8mm',
                  border: `${isPreview ? '1px' : '0.18mm'} solid ${design.accentColor}44`,
                  borderRadius: isPreview ? '7px' : '0.9mm',
                  pointerEvents: 'none',
                }}
              />
            )}

            {isDark && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: isPreview ? '4px' : '0.8mm',
                  backgroundColor: design.accentColor,
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Built-in header strip backdrop */}
            <div
              style={{
                position: 'absolute',
                top: isGeometric ? (isPreview ? '5px' : '0.9mm') : 0,
                left: isGeometric ? (isPreview ? '5px' : '0.9mm') : 0,
                right: isGeometric ? (isPreview ? '5px' : '0.9mm') : 0,
                height: '24%',
                backgroundColor: !ecoPrint && isBarPattern ? design.accentColor : 'transparent',
                borderBottom: ecoPrint
                  ? `${isPreview ? '1px' : '0.18mm'} solid ${resolvedAccent}55`
                  : !isBarPattern && !isDark
                    ? `${isPreview ? '1px' : '0.18mm'} solid ${design.accentColor}28`
                    : isDark
                      ? `${isPreview ? '1px' : '0.18mm'} solid rgba(255,255,255,0.12)`
                      : 'none',
                pointerEvents: 'none',
              }}
            />

            {/* Built-in footer rule backdrop */}
            <div
              style={{
                position: 'absolute',
                bottom: isGeometric ? (isPreview ? '5px' : '0.9mm') : 0,
                left: isGeometric ? (isPreview ? '5px' : '0.9mm') : 0,
                right: isGeometric ? (isPreview ? '5px' : '0.9mm') : 0,
                height: '22%',
                borderTop: ecoPrint
                  ? `${isPreview ? '1px' : '0.15mm'} solid ${resolvedAccent}40`
                  : isDark
                    ? `${isPreview ? '1px' : '0.15mm'} solid rgba(255,255,255,0.12)`
                    : `${isPreview ? '1px' : '0.15mm'} solid ${design.accentColor}24`,
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>
      )}

      {/* 1. Network Name */}
      {networkText &&
        renderPositionedElement(
          'network',
          design.networkPos.x,
          design.networkPos.y,
          networkText,
          {
            color: colorForY(design.networkPos.y),
            fontSize: `${(design.networkPos.fontSize * scaleFactor).toFixed(2)}pt`,
            fontWeight: 700,
            textShadow: customShadow,
            maxWidth: '45%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }
        )}

      {/* 2. Price */}
      {priceText &&
        renderPositionedElement(
          'price',
          design.pricePos.x,
          design.pricePos.y,
          priceText,
          {
            color: colorForY(design.pricePos.y, true),
            fontSize: `${(design.pricePos.fontSize * scaleFactor).toFixed(2)}pt`,
            fontWeight: 800,
            fontVariantNumeric: 'tabular-nums',
            textShadow: customShadow,
          },
          'auto'
        )}

      {/* 3. Code Block (User Only or User + Pass) */}
      {renderPositionedElement(
        'code',
        design.codeX,
        design.codeY,
        voucherType === 'user_only' ? (
          <span
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontWeight: 700,
              fontSize: codeFontCss,
              lineHeight: 1,
              letterSpacing: '0.03em',
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
              display: 'inline-block',
            }}
          >
            {card.username}
          </span>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: isPreview ? '3px' : '0.4mm',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isPreview ? '5px' : '0.9mm',
                whiteSpace: 'nowrap',
                lineHeight: 1,
              }}
            >
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: labelFontCss,
                  fontWeight: 600,
                  opacity: 0.78,
                  color: colorForY(design.codeY),
                }}
              >
                U:
              </span>
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: codeFontCss,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {card.username}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isPreview ? '5px' : '0.9mm',
                whiteSpace: 'nowrap',
                lineHeight: 1,
              }}
            >
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: labelFontCss,
                  fontWeight: 600,
                  opacity: 0.78,
                  color: colorForY(design.codeY),
                }}
              >
                P:
              </span>
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: codeFontCss,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {card.password ?? card.username}
              </span>
            </div>
          </div>
        ),
        {
          color: resolvedCodeColor,
          maxWidth: '47.5%',
          textAlign: 'center',
          textShadow: customShadow,
        },
        'ltr'
      )}

      {/* 4. Data Limit (GB) */}
      {dataText &&
        renderPositionedElement(
          'data',
          design.dataPos.x,
          design.dataPos.y,
          dataText,
          {
            color: colorForY(design.dataPos.y),
            fontSize: `${(design.dataPos.fontSize * scaleFactor).toFixed(2)}pt`,
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            textShadow: customShadow,
          },
          'auto'
        )}

      {/* 5. Days (independent element) */}
      {daysText &&
        renderPositionedElement(
          'days',
          design.daysPos.x,
          design.daysPos.y,
          daysText,
          {
            color: colorForY(design.daysPos.y),
            fontSize: `${(design.daysPos.fontSize * scaleFactor).toFixed(2)}pt`,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            textShadow: customShadow,
          },
          'auto'
        )}

      {/* 6. Hours (independent element) */}
      {hoursText &&
        renderPositionedElement(
          'hours',
          design.hoursPos.x,
          design.hoursPos.y,
          hoursText,
          {
            color: colorForY(design.hoursPos.y),
            fontSize: `${(design.hoursPos.fontSize * scaleFactor).toFixed(2)}pt`,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            textShadow: customShadow,
          },
          'auto'
        )}

      {/* 7. Support Phone */}
      {phoneText &&
        renderPositionedElement(
          'phone',
          design.phonePos.x,
          design.phonePos.y,
          phoneText,
          {
            color: colorForY(design.phonePos.y),
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: `${(design.phonePos.fontSize * scaleFactor).toFixed(2)}pt`,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            textShadow: customShadow,
          },
          'ltr'
        )}
    </div>
  );
};
