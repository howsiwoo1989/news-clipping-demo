export const HANGUL_RANGE='U+1100-11FF,U+3130-318F,U+A960-A97F,U+AC00-D7FF';

// Match actual Word-exported glyphs: Times New Roman for Latin in headings/date,
// Malgun Gothic for Hangul. The DOC's "dotum" is substituted by Word.
// Subtitle, body and source use Malgun Gothic for every character.
export const DOCUMENT_FONT_CSS=`
@font-face{font-family:ClippingDocument;src:local("Times New Roman"),local("TimesNewRomanPSMT");font-weight:400;font-style:normal}
@font-face{font-family:ClippingDocument;src:local("Times New Roman Bold"),local("TimesNewRomanPS-BoldMT");font-weight:700;font-style:normal}
@font-face{font-family:ClippingDocument;src:local("Malgun Gothic"),local("맑은 고딕");font-weight:400;font-style:normal;unicode-range:${HANGUL_RANGE}}
@font-face{font-family:ClippingDocument;src:local("Malgun Gothic Bold"),local("맑은 고딕 Bold");font-weight:700;font-style:normal;unicode-range:${HANGUL_RANGE}}
@font-face{font-family:ClippingBody;src:local("Malgun Gothic"),local("맑은 고딕");font-weight:400;font-style:normal}
/* Word substitutes the reference's lowercase "dotum" with Times New Roman.
   Match its exported masthead explicitly instead of repeating that font lookup. */
@font-face{font-family:ClippingMasthead;src:local("Times New Roman Bold"),local("TimesNewRomanPS-BoldMT");font-weight:700;font-style:normal}
@font-face{font-family:ClippingDate;src:local("Times New Roman"),local("TimesNewRomanPSMT");font-weight:400;font-style:normal}
@font-face{font-family:ClippingDate;src:local("Malgun Gothic"),local("맑은 고딕");font-weight:400;font-style:normal;unicode-range:${HANGUL_RANGE}}
`;
