import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { FONTS } from '../../theme/tokens';

export default function BeverageArtwork({ product, height = 78 }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.image && !imgFailed) {
    return (
      <View style={[styles.wrap, { height }]}>
        <Image
          source={product.image}
          accessibilityLabel={product.name || product.title}
          resizeMode="contain"
          onError={() => setImgFailed(true)}
          style={styles.image}
        />
      </View>
    );
  }

  const { shape, liquid, accent, cap } = product;

  return (
    <View style={[styles.wrap, { height }]}>
      <Svg viewBox="0 0 120 84" width="100%" height={height}>
        {shape === 'bottle' && (
          <G>
            <Rect x="48" y="8" width="24" height="8" rx="3" fill={cap} />
            <Path
              d="M51 16 h18 v8 c0 5 11 10 11 20 v28 a8 8 0 0 1 -8 8 h-24 a8 8 0 0 1 -8 -8 v-28 c0 -10 11 -15 11 -20 z"
              fill={liquid}
              stroke={accent}
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
            <Rect x="40" y="42" width="40" height="17" rx="3" fill={accent} />
            <Rect x="46" y="48" width="28" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.88" />
            <Path
              d="M46 29 q2 -5 4 -7"
              stroke="#FFFFFF"
              strokeOpacity="0.55"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        )}

        {shape === 'water' && (
          <G>
            <Rect x="49" y="8" width="22" height="7" rx="2.5" fill={cap} />
            <Path
              d="M52 15 h16 v7 c0 4 10 8 10 18 v32 a7 7 0 0 1 -7 7 h-22 a7 7 0 0 1 -7 -7 v-32 c0 -10 10 -14 10 -18 z"
              fill={liquid}
              stroke={accent}
              strokeOpacity="0.4"
              strokeWidth="1.5"
            />
            <Line x1="42" y1="36" x2="78" y2="36" stroke={accent} strokeOpacity="0.22" strokeWidth="1.5" />
            <Line x1="42" y1="63" x2="78" y2="63" stroke={accent} strokeOpacity="0.22" strokeWidth="1.5" />
            <Rect x="42" y="42" width="36" height="15" rx="2.5" fill={accent} />
            <Circle cx="60" cy="49.5" r="3.5" fill="#FFFFFF" fillOpacity="0.9" />
            <Path
              d="M47 26 q2 -4 3 -6"
              stroke="#FFFFFF"
              strokeOpacity="0.7"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        )}

        {shape === 'sport' && (
          <G>
            <Rect x="47" y="7" width="26" height="9" rx="3" fill={cap} />
            <Rect x="52" y="16" width="16" height="6" rx="2" fill={accent} fillOpacity="0.8" />
            <Path
              d="M45 22 h30 l4 12 v10 l-4 8 l4 8 v12 a6 6 0 0 1 -6 6 h-26 a6 6 0 0 1 -6 -6 v-12 l4 -8 l-4 -8 v-10 z"
              fill={liquid}
              stroke={accent}
              strokeOpacity="0.4"
              strokeWidth="1.5"
            />
            <Rect x="41" y="38" width="38" height="14" rx="2" fill={accent} />
            <Polygon points="61,40 56,46 60,46 58,50 64,44 60,44" fill="#FFFFFF" />
            <Path
              d="M49 27 v10"
              stroke="#FFFFFF"
              strokeOpacity="0.5"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </G>
        )}

        {shape === 'sixpack' && (
          <G>
            {[34, 52, 70].map((x) => (
              <G key={`b-${x}`}>
                <Rect x={x + 2} y="12" width="12" height="5" rx="2" fill={cap} />
                <Rect
                  x={x}
                  y="17"
                  width="16"
                  height="46"
                  rx="5"
                  fill={liquid}
                  fillOpacity="0.78"
                  stroke={accent}
                  strokeOpacity="0.3"
                  strokeWidth="1"
                />
              </G>
            ))}
            {[28, 46, 64].map((x) => (
              <G key={`f-${x}`}>
                <Rect x={x + 5} y="18" width="12" height="5" rx="2" fill={cap} />
                <Rect
                  x={x + 2}
                  y="23"
                  width="18"
                  height="46"
                  rx="5.5"
                  fill={liquid}
                  stroke={accent}
                  strokeOpacity="0.4"
                  strokeWidth="1.2"
                />
              </G>
            ))}
            <Rect x="26" y="42" width="68" height="28" rx="6" fill={accent} />
            <Rect x="46" y="51" width="28" height="10" rx="5" fill="#FFFFFF" fillOpacity="0.9" />
            <SvgText
              x="60"
              y="59"
              textAnchor="middle"
              fontFamily={FONTS.headlineExtraBold}
              fontSize="8.5"
              fontWeight="800"
              fill={accent}
            >
              6PK
            </SvgText>
          </G>
        )}

        {shape === 'crate' && (
          <G>
            <G fill={liquid} stroke={accent} strokeOpacity="0.35" strokeWidth="1">
              <Rect x="28" y="16" width="11" height="22" rx="3" />
              <Rect x="41" y="16" width="11" height="22" rx="3" />
              <Rect x="54" y="16" width="11" height="22" rx="3" />
              <Rect x="67" y="16" width="11" height="22" rx="3" />
              <Rect x="80" y="16" width="11" height="22" rx="3" />
            </G>
            <G fill={cap}>
              <Rect x="30" y="12" width="7" height="4" rx="1.5" />
              <Rect x="43" y="12" width="7" height="4" rx="1.5" />
              <Rect x="56" y="12" width="7" height="4" rx="1.5" />
              <Rect x="69" y="12" width="7" height="4" rx="1.5" />
              <Rect x="82" y="12" width="7" height="4" rx="1.5" />
            </G>
            <Rect x="22" y="34" width="76" height="40" rx="6" fill={accent} />
            <Rect x="46" y="40" width="28" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.28" />
            <Rect x="34" y="52" width="52" height="14" rx="4" fill="#FFFFFF" fillOpacity="0.92" />
            <SvgText
              x="60"
              y="62.2"
              textAnchor="middle"
              fontFamily={FONTS.headlineExtraBold}
              fontSize="9.5"
              fontWeight="800"
              fill={accent}
            >
              CAJA x24
            </SvgText>
          </G>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
