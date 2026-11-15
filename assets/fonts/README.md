# Card fonts

Geist and Geist Mono (SIL OFL 1.1, see LICENSE.txt), used only by the card renderer.
Satori (next/og) can't read woff2, so these are TTFs from the `geist` npm package (v1.9.2).

They are modified: all OpenType layout features are stripped. With them, Satori
mis-measures words that hit GSUB substitutions and leaves visible gaps after them
("contribution  is"). Regenerate with:

    pyftsubset Geist-Regular.ttf --unicodes='*' --layout-features='' --output-file=out.ttf
