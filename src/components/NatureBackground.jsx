// Fond d'écran généré en SVG : motif organique de feuilles et de champs,
// dans la palette terroir du projet. Pas de dépendance externe, pas de
// risque de droits d'auteur, rendu fluide même sans connexion.

export default function NatureBackground() {
  return (
    <svg
      className="nature-bg"
      viewBox="0 0 800 1200"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="skyGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FAF6EE" />
          <stop offset="60%" stopColor="#F3ECDA" />
          <stop offset="100%" stopColor="#E8DCC4" />
        </linearGradient>
        <pattern id="leafPattern" width="180" height="180" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
          <path
            d="M90 30C90 30 50 55 50 95C50 125 70 150 90 150C110 150 130 125 130 95C130 55 90 30 90 30Z"
            fill="#4A5D3A"
            opacity="0.05"
          />
          <path d="M90 150V60" stroke="#4A5D3A" strokeWidth="1.5" opacity="0.05" />
        </pattern>
      </defs>

      <rect width="800" height="1200" fill="url(#skyGradient)" />
      <rect width="800" height="1200" fill="url(#leafPattern)" />

      {/* Collines de champs en bas */}
      <path
        d="M0 950C150 900 250 980 400 940C550 900 650 970 800 930V1200H0V950Z"
        fill="#4A5D3A"
        opacity="0.07"
      />
      <path
        d="M0 1020C180 980 300 1040 450 1000C600 960 700 1030 800 1000V1200H0V1020Z"
        fill="#C2622D"
        opacity="0.06"
      />

      {/* Branche d'olivier stylisée, coin supérieur */}
      <g opacity="0.10" stroke="#4A5D3A" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M650 40C620 70 600 100 610 140" />
        <ellipse cx="600" cy="60" rx="18" ry="9" transform="rotate(-30 600 60)" fill="#4A5D3A" stroke="none" />
        <ellipse cx="625" cy="85" rx="18" ry="9" transform="rotate(20 625 85)" fill="#4A5D3A" stroke="none" />
        <ellipse cx="605" cy="115" rx="18" ry="9" transform="rotate(-25 605 115)" fill="#4A5D3A" stroke="none" />
      </g>

      {/* Épi de blé stylisé, coin inférieur */}
      <g opacity="0.09" stroke="#C2622D" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M120 1150C120 1080 120 1020 120 980" />
        <path d="M120 1000C108 992 96 994 90 1004" />
        <path d="M120 1000C132 992 144 994 150 1004" />
        <path d="M120 1030C108 1022 96 1024 90 1034" />
        <path d="M120 1030C132 1022 144 1024 150 1034" />
        <path d="M120 1060C108 1052 96 1054 90 1064" />
        <path d="M120 1060C132 1052 144 1054 150 1064" />
      </g>
    </svg>
  );
}
