import type { ReactNode } from 'react'

// Die Figur ist nach design/vorlage-1.png und vorlage-2.png gezeichnet. Farben und Bewegung stehen in stil.css.
// Alle Posen liegen übereinander: gleiche Kopfbreite, gleiche Standhöhe. Die geschlossenen Augen stammen aus vorlage-1.png.

const NEUTRAL = (
  <g transform="translate(-12.5 -7.5) scale(0.2500)">
    <ellipse className="f-boden" cx="372" cy="922" rx="337" ry="46"/>
    <path className="f-koerper" d="M232 460C165 530 128 640 128 738C128 860 165 915 222 915C295 915 308 838 345 838C385 838 400 918 476 918C525 918 552 875 571 838C600 806 614 765 614 715C614 610 545 520 440 466Z"/>
    <path className="f-schatten" d="M224 470C275 522 365 521 408 497L418 460L240 455Z"/>
    <path className="f-schaerpe" d="M417 466C405 525 345 590 290 635C220 692 165 732 132 786C136 815 143 838 152 860C165 815 215 782 260 757C366 696 458 636 462 520C462 505 460 492 456 480L430 464Z"/>
    <path className="f-kopf" d="M90 280C90 158 197 60 330 60C463 60 570 158 570 280C570 393 463 484 330 484C197 484 90 393 90 280Z"/>
    <ellipse className="f-gesicht" cx="191" cy="244" rx="25" ry="36" transform="rotate(4 191 244)"/>
    <ellipse className="f-gesicht" cx="414" cy="281" rx="25" ry="37" transform="rotate(4 414 281)"/>
    <path className="s-gesicht" strokeWidth="23" d="M254 298C270 335 325 335 334 309"/>
    <path className="s-funke" strokeWidth="36" d="M627 193L677 131"/>
    <path className="s-funke" strokeWidth="36" d="M668 249L756 217"/>
  </g>
)
const WINKT = (
  <g transform="translate(-35.6 -15.2) scale(0.2548)">
    <ellipse className="f-boden" cx="402" cy="920" rx="362" ry="55"/>
    <g className="winkarm">
    <path className="f-koerper" d="M540 455C615 405 650 365 675 310C688 275 705 245 745 245C780 245 803 270 803 315C803 410 720 535 604 607L530 600Z"/>
    </g>
    <path className="f-koerper" d="M212 790C190 850 200 931 270 931C345 931 370 823 416 823C450 823 440 926 523 926C590 926 609 850 609 740L606 604L585 424L300 465L230 740Z"/>
    <path className="f-schaerpe" d="M548 448L484 476C465 550 370 625 270 672L217 757L212 795C366 760 547 628 548 448Z"/>
    <path className="f-arm" d="M297 469C190 490 98 560 98 645C98 700 150 757 208 757C250 757 278 725 278 695C278 688 277 680 275 674C370 625 455 560 484 476L400 440Z"/>
    <path className="f-schatten" d="M295 470C345 512 400 525 462 517C470 505 478 492 484 474L400 440Z"/>
    <ellipse className="f-kopf" cx="414.5" cy="283" rx="238" ry="203" transform="rotate(-14 414.5 283)"/>
    <path className="s-gesicht" strokeWidth="25" d="M316 285C320 238 370 228 393 265"/>
    <path className="s-gesicht" strokeWidth="23" d="M509 239C513 190 560 190 574 223"/>
    <path className="s-gesicht" strokeWidth="26" d="M418 310C444 334 498 332 505 289"/>
    <path className="f-funke" d="M724 64A20 20 0 1 1 760 80L721 147A12 12 0 0 1 700 137Z"/>
    <path className="f-funke" d="M814 121A20 20 0 1 1 835 155L763 191A12 12 0 0 1 751 171Z"/>
  </g>
)
const TAG_OFFEN = (
  <>
    <path className="f-feld" d="M508 545l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM566 550l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM498 603l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM556 608l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7Z"/>
  </>
)
const TAG_ERLEDIGT = (
  <>
    <ellipse className="f-haken" cx="547" cy="595" rx="55" ry="55"/>
    <path className="s-haken" strokeWidth="17" d="M521 593L538 612L574 580"/>
  </>
)
const kalender = (tag: ReactNode) => (
  <g transform="translate(-15.1 -11.6) scale(0.2553)">
    <ellipse className="f-boden" cx="379" cy="910" rx="353" ry="56"/>
    <path className="f-koerper" d="M650 457C715 452 732 500 732 548C732 610 690 665 630 692L600 600Z"/>
    <path className="f-koerper" d="M215 445L400 450L587 700C587 760 586 790 580 830C573 880 545 911 492 911C415 911 430 823 390 823C350 823 350 915 270 915C205 915 185 850 185 760L198 478Z"/>
    <path className="f-schaerpe" d="M345 560L268 625L340 655ZM184 740L240 768L186 789Z"/>
    <ellipse className="f-kopf" cx="333.5" cy="258" rx="238" ry="201" transform="rotate(-14 333.5 258)"/>
    <g className="augen-offen">
    <ellipse className="f-gesicht" cx="245" cy="252" rx="28" ry="34" transform="rotate(-4 245 252)"/>
    <ellipse className="f-gesicht" cx="443" cy="206" rx="27" ry="34" transform="rotate(-8 443 206)"/>
    </g>
    <g className="augen-zu">
    <path className="s-gesicht" strokeWidth="23" d="M211 250C225 276 267 276 279 247"/>
    <path className="s-gesicht" strokeWidth="23" d="M409 205C423 232 467 230 478 199"/>
    </g>
    <path className="s-gesicht" strokeWidth="25" d="M315 295C340 318 390 315 400 273"/>
    <path className="f-funke" d="M655 220A19 19 0 1 1 688 238L647 298A12 12 0 0 1 626 286Z"/>
    <path className="f-funke" d="M735 280A19 19 0 1 1 754 313L682 347A12 12 0 0 1 670 326Z"/>
    <path className="f-blatt" d="M390 394L655 408Q674 410 672 428L636 698Q633 712 618 711L345 690Q328 688 330 670L363 415Q367 393 390 394Z"/>
    <path className="f-leiste" d="M410 392L625 403Q641 404 640 420L635 445Q632 460 618 459L405 445Q391 443 393 428L397 405Q399 392 410 392Z"/>
    <path className="s-ring" strokeWidth="34" d="M448 380L443 409"/>
    <path className="s-ring" strokeWidth="34" d="M590 388L584 417"/>
    <path className="f-feld" d="M403 475l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM460 479l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM518 483l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM577 488l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM392 534l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM450 540l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM383 593l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7ZM440 598l24 2q8 1 7 9l-2 21q-1 8 -9 7l-24 -2q-8 -1 -7 -9l2 -21q1 -8 9 -7Z"/>
    {tag}
    <path className="f-arm" d="M220 450C146 508 110 570 110 635C113 720 190 775 275 775C345 775 389 740 389 700C389 660 355 645 325 642C290 637 266 625 250 600C228 565 228 510 203 475Z"/>
  </g>
)

/** Kurzer Auftritt vor der ruhigen Pose: Gruß beim Öffnen der App oder Kalender mit Häkchen nach einem Eintrag */
export type Auftritt = 'gruss' | 'eintrag' | null

/**
 * Reine Dekoration, nur auf dem Startbildschirm. In Ruhe hält sie den Kalender. Sie kennt weder Stufe noch Beschwerden und reagiert deshalb immer gleich.
 * Ohne Bewegung (prefers-reduced-motion) zeigt stil.css nur die neutrale Pose.
 * nachStartbild: wartet mit dem Gruß, bis das türkise Startbild verschwunden ist.
 */
export function Begleiter({ auftritt, nachStartbild }: { auftritt: Auftritt; nachStartbild?: boolean }) {
  return (
    <span className={`begleiter${nachStartbild ? ' nach-startbild' : ''}${auftritt ? ` mit-auftritt ${auftritt}` : ''}`} aria-hidden="true">
      <svg viewBox="-27 -4 222 240">
        <g className="grundpose">
          <g className="pose-neutral">{NEUTRAL}</g>
          <g className="pose-kalender">{kalender(TAG_OFFEN)}</g>
        </g>
        {auftritt && <g className="pose-auftritt">{auftritt === 'gruss' ? WINKT : kalender(TAG_ERLEDIGT)}</g>}
      </svg>
    </span>
  )
}
