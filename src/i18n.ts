// Minimal i18n: English plus 12 languages. TypeScript enforces that every language has every key.
const baseEn = {
  mode: 'Mode', modeCpu: 'Play the computer', modeLocal: 'Two players, one screen',
  color: 'Your colour', white: 'White', black: 'Black', strength: 'Computer strength',
  board: 'Board', wood: 'Wood', marble: 'Marble', plain: 'Plain', sound: 'Sound',
  camera: 'Camera view', top: 'Top', side: 'Side', newGame: 'New game', undo: 'Undo', language: 'Language',
  promote: 'Promote pawn to', queen: 'Queen', rook: 'Rook', bishop: 'Bishop', knight: 'Knight', cancel: 'Cancel',
  whiteTone: 'White pieces', blackTone: 'Black pieces', toneReset: 'Reset piece colours', capturedPieces: 'Captured pieces', coords: 'Coordinates', menu: 'Menu', moves: 'Moves', toMove_w: 'White to move.', toMove_b: 'Black to move.', check: 'Check!',
  thinking: 'Computer is thinking…', win_w: 'Checkmate. White wins.', win_b: 'Checkmate. Black wins.', draw: 'Draw.',
  engineMissing: 'Chess engine not found. Run "npm install" again.', engineError: 'The computer could not move.',
};
// Strings for online play (FICS). Translated for de/it/es/fr; other languages fall back to English.
const ficsEn = {
  modeFics: 'Play online (FICS)', ficsUser: 'FICS username (empty = guest)', ficsPassword: 'Password (sent unencrypted)',
  ficsConnect: 'Connect', ficsDisconnect: 'Disconnect', ficsMinutes: 'Minutes', ficsIncrement: 'Increment (s)',
  ficsRated: 'Rated game', ficsSeek: 'Find opponent', resign: 'Resign', offerDraw: 'Offer / accept draw',
  ficsConnecting: 'Connecting to {service}…', ficsConnected: 'Connected as {name}.', ficsSeeking: 'Looking for an opponent…',
  ficsClosed: 'Connection closed.', ficsFailed: 'Connection failed.', ficsLoginFailed: 'Login failed.',
  ficsGameStart: 'Game started: {white} vs {black}.',
  // Lichess
  modeLichess: 'Play online (Lichess)', lichessToken: 'Lichess API token', lichessRemember: 'Remember token on this device',
  lichessHint: 'Create a personal token at lichess.org/account/oauth/token with the permissions "Play games with the board API" and, to challenge players, "Create, accept, decline challenges".',
  lichessGetToken: 'Create token', lichessTokenMissing: 'Please enter a Lichess API token.',
  lichessTooFast: 'Lichess only allows rapid and slower games in apps (estimated duration of at least 8 minutes, e.g. 10+0).',
  lichessError: 'Lichess: {text}', lichessDrawOffered: 'Your opponent offers a draw. Press "Offer / accept draw" to accept.',
  whiteWins: 'White wins.', blackWins: 'Black wins.', lichessMate: 'Checkmate.', lichessResign: 'Resignation.',
  lichessTimeout: 'Time out.', lichessStalemate: 'Stalemate.', lichessAborted: 'Game aborted.', lichessOver: 'Game over.',
  opponentName: 'Opponent username (optional)', challenge: 'Challenge player',
  challengeSent: 'Challenge sent to {name}. Waiting for an answer…', opponentMissing: 'Please enter the opponent’s username.',
  linkCopied: 'The browser could not be opened. The link was copied to the clipboard.',
  accept: 'Accept', decline: 'Decline', resizeMenu: 'Resize menu (double-click to reset)',
  celebrations: 'Win/lose animations', youWin: 'You win!', winSub: 'Congratulations – well played!', loseTitle: 'Good game!',
  loseSub: 'You lost this one. Ready for a rematch?', drawTitle: 'Draw', drawSub: 'Well played by both sides.',
  playAgain: 'Play again', closeLabel: 'Close',
  challengeRated: '{name} challenges you ({tc}, rated).', challengeCasual: '{name} challenges you ({tc}, casual).',
};
const en = { ...baseEn, ...ficsEn };
type BaseKey = keyof typeof baseEn;
type FicsKey = keyof typeof ficsEn;
export type Key = BaseKey | FicsKey;
type Dict = Record<BaseKey, string> & Partial<Record<FicsKey, string>>;

export const LANGUAGES = {
  en: 'English', de: 'Deutsch', it: 'Italiano', es: 'Español', fr: 'Français', pt: 'Português',
  nl: 'Nederlands', pl: 'Polski', ru: 'Русский', tr: 'Türkçe', ja: '日本語', zh: '中文（简体）', ko: '한국어',
} as const;
export type Lang = keyof typeof LANGUAGES;

const STRINGS: Record<Lang, Dict> = {
  en,
  de: {
    mode: 'Modus', modeCpu: 'Gegen den Computer spielen', modeLocal: 'Zwei Spieler, ein Bildschirm',
    color: 'Deine Farbe', white: 'Weiß', black: 'Schwarz', strength: 'Computerstärke',
    board: 'Brett', wood: 'Holz', marble: 'Marmor', plain: 'Einfarbig', sound: 'Ton',
    camera: 'Kameraansicht', top: 'Oben', side: 'Seite', newGame: 'Neues Spiel', undo: 'Zurück', language: 'Sprache',
    promote: 'Bauer umwandeln in', queen: 'Dame', rook: 'Turm', bishop: 'Läufer', knight: 'Springer', cancel: 'Abbrechen',
    whiteTone: 'Weiße Figuren', blackTone: 'Schwarze Figuren', toneReset: 'Figurenfarben zurücksetzen', capturedPieces: 'Geschlagene Figuren', coords: 'Koordinaten', menu: 'Menü', moves: 'Züge', toMove_w: 'Weiß ist am Zug.', toMove_b: 'Schwarz ist am Zug.', check: 'Schach!',
    thinking: 'Der Computer denkt nach …', win_w: 'Schachmatt. Weiß gewinnt.', win_b: 'Schachmatt. Schwarz gewinnt.', draw: 'Remis.',
    engineMissing: 'Schachengine nicht gefunden. Führe „npm install“ erneut aus.', engineError: 'Der Computer konnte nicht ziehen.',
  },
  it: {
    mode: 'Modalità', modeCpu: 'Gioca contro il computer', modeLocal: 'Due giocatori, uno schermo',
    color: 'Il tuo colore', white: 'Bianco', black: 'Nero', strength: 'Forza del computer',
    board: 'Scacchiera', wood: 'Legno', marble: 'Marmo', plain: 'Tinta unita', sound: 'Suono',
    camera: 'Vista della telecamera', top: 'Alto', side: 'Lato', newGame: 'Nuova partita', undo: 'Indietro', language: 'Lingua',
    promote: 'Promuovi il pedone a', queen: 'Donna', rook: 'Torre', bishop: 'Alfiere', knight: 'Cavallo', cancel: 'Annulla',
    whiteTone: 'Pezzi bianchi', blackTone: 'Pezzi neri', toneReset: 'Ripristina colori dei pezzi', capturedPieces: 'Pezzi catturati', coords: 'Coordinate', menu: 'Menu', moves: 'Mosse', toMove_w: 'Muove il Bianco.', toMove_b: 'Muove il Nero.', check: 'Scacco!',
    thinking: 'Il computer sta pensando…', win_w: 'Scacco matto. Vince il Bianco.', win_b: 'Scacco matto. Vince il Nero.', draw: 'Patta.',
    engineMissing: 'Motore scacchistico non trovato. Esegui di nuovo "npm install".', engineError: 'Il computer non è riuscito a muovere.',
  },
  es: {
    mode: 'Modo', modeCpu: 'Jugar contra el ordenador', modeLocal: 'Dos jugadores, una pantalla',
    color: 'Tu color', white: 'Blancas', black: 'Negras', strength: 'Fuerza del ordenador',
    board: 'Tablero', wood: 'Madera', marble: 'Mármol', plain: 'Liso', sound: 'Sonido',
    camera: 'Vista de cámara', top: 'Arriba', side: 'Lateral', newGame: 'Nueva partida', undo: 'Deshacer', language: 'Idioma',
    promote: 'Coronar el peón como', queen: 'Dama', rook: 'Torre', bishop: 'Alfil', knight: 'Caballo', cancel: 'Cancelar',
    whiteTone: 'Piezas blancas', blackTone: 'Piezas negras', toneReset: 'Restablecer colores de las piezas', capturedPieces: 'Piezas capturadas', coords: 'Coordenadas', menu: 'Menú', moves: 'Jugadas', toMove_w: 'Juegan las blancas.', toMove_b: 'Juegan las negras.', check: '¡Jaque!',
    thinking: 'El ordenador está pensando…', win_w: 'Jaque mate. Ganan las blancas.', win_b: 'Jaque mate. Ganan las negras.', draw: 'Tablas.',
    engineMissing: 'Motor de ajedrez no encontrado. Ejecuta «npm install» de nuevo.', engineError: 'El ordenador no pudo mover.',
  },
  fr: {
    mode: 'Mode', modeCpu: 'Jouer contre l’ordinateur', modeLocal: 'Deux joueurs, un écran',
    color: 'Votre couleur', white: 'Blancs', black: 'Noirs', strength: 'Niveau de l’ordinateur',
    board: 'Échiquier', wood: 'Bois', marble: 'Marbre', plain: 'Uni', sound: 'Son',
    camera: 'Vue de la caméra', top: 'Dessus', side: 'Côté', newGame: 'Nouvelle partie', undo: 'Annuler le coup', language: 'Langue',
    promote: 'Promouvoir le pion en', queen: 'Dame', rook: 'Tour', bishop: 'Fou', knight: 'Cavalier', cancel: 'Fermer',
    whiteTone: 'Pièces blanches', blackTone: 'Pièces noires', toneReset: 'Réinitialiser les couleurs des pièces', capturedPieces: 'Pièces capturées', coords: 'Coordonnées', menu: 'Menu', moves: 'Coups', toMove_w: 'Les Blancs jouent.', toMove_b: 'Les Noirs jouent.', check: 'Échec !',
    thinking: 'L’ordinateur réfléchit…', win_w: 'Échec et mat. Les Blancs gagnent.', win_b: 'Échec et mat. Les Noirs gagnent.', draw: 'Partie nulle.',
    engineMissing: 'Moteur d’échecs introuvable. Relancez « npm install ».', engineError: 'L’ordinateur n’a pas pu jouer.',
  },
  pt: {
    mode: 'Modo', modeCpu: 'Jogar contra o computador', modeLocal: 'Dois jogadores, uma tela',
    color: 'Sua cor', white: 'Brancas', black: 'Pretas', strength: 'Força do computador',
    board: 'Tabuleiro', wood: 'Madeira', marble: 'Mármore', plain: 'Liso', sound: 'Som',
    camera: 'Vista da câmera', top: 'Cima', side: 'Lateral', newGame: 'Novo jogo', undo: 'Desfazer', language: 'Idioma',
    promote: 'Promover o peão para', queen: 'Dama', rook: 'Torre', bishop: 'Bispo', knight: 'Cavalo', cancel: 'Cancelar',
    whiteTone: 'Peças brancas', blackTone: 'Peças pretas', toneReset: 'Restaurar cores das peças', capturedPieces: 'Peças capturadas', coords: 'Coordenadas', menu: 'Menu', moves: 'Lances', toMove_w: 'Vez das brancas.', toMove_b: 'Vez das pretas.', check: 'Xeque!',
    thinking: 'O computador está pensando…', win_w: 'Xeque-mate. As brancas vencem.', win_b: 'Xeque-mate. As pretas vencem.', draw: 'Empate.',
    engineMissing: 'Motor de xadrez não encontrado. Execute "npm install" novamente.', engineError: 'O computador não conseguiu jogar.',
  },
  nl: {
    mode: 'Modus', modeCpu: 'Tegen de computer spelen', modeLocal: 'Twee spelers, één scherm',
    color: 'Jouw kleur', white: 'Wit', black: 'Zwart', strength: 'Sterkte van de computer',
    board: 'Bord', wood: 'Hout', marble: 'Marmer', plain: 'Effen', sound: 'Geluid',
    camera: 'Camerastandpunt', top: 'Boven', side: 'Zijkant', newGame: 'Nieuw spel', undo: 'Zet terug', language: 'Taal',
    promote: 'Pion promoveren tot', queen: 'Dame', rook: 'Toren', bishop: 'Loper', knight: 'Paard', cancel: 'Annuleren',
    whiteTone: 'Witte stukken', blackTone: 'Zwarte stukken', toneReset: 'Stukkleuren herstellen', capturedPieces: 'Geslagen stukken', coords: 'Coördinaten', menu: 'Menu', moves: 'Zetten', toMove_w: 'Wit is aan zet.', toMove_b: 'Zwart is aan zet.', check: 'Schaak!',
    thinking: 'De computer denkt na…', win_w: 'Schaakmat. Wit wint.', win_b: 'Schaakmat. Zwart wint.', draw: 'Remise.',
    engineMissing: 'Schaakengine niet gevonden. Voer "npm install" opnieuw uit.', engineError: 'De computer kon niet zetten.',
  },
  pl: {
    mode: 'Tryb', modeCpu: 'Graj z komputerem', modeLocal: 'Dwóch graczy, jeden ekran',
    color: 'Twój kolor', white: 'Białe', black: 'Czarne', strength: 'Siła komputera',
    board: 'Szachownica', wood: 'Drewno', marble: 'Marmur', plain: 'Jednolita', sound: 'Dźwięk',
    camera: 'Widok kamery', top: 'Góra', side: 'Bok', newGame: 'Nowa gra', undo: 'Cofnij', language: 'Język',
    promote: 'Promuj pionka na', queen: 'Hetman', rook: 'Wieża', bishop: 'Goniec', knight: 'Skoczek', cancel: 'Anuluj',
    whiteTone: 'Białe figury', blackTone: 'Czarne figury', toneReset: 'Przywróć kolory figur', capturedPieces: 'Zbite figury', coords: 'Współrzędne', menu: 'Menu', moves: 'Ruchy', toMove_w: 'Ruch białych.', toMove_b: 'Ruch czarnych.', check: 'Szach!',
    thinking: 'Komputer myśli…', win_w: 'Mat. Wygrywają białe.', win_b: 'Mat. Wygrywają czarne.', draw: 'Remis.',
    engineMissing: 'Nie znaleziono silnika szachowego. Uruchom ponownie „npm install”.', engineError: 'Komputer nie mógł wykonać ruchu.',
  },
  ru: {
    mode: 'Режим', modeCpu: 'Игра против компьютера', modeLocal: 'Два игрока, один экран',
    color: 'Ваш цвет', white: 'Белые', black: 'Чёрные', strength: 'Сила компьютера',
    board: 'Доска', wood: 'Дерево', marble: 'Мрамор', plain: 'Однотонная', sound: 'Звук',
    camera: 'Вид камеры', top: 'Сверху', side: 'Сбоку', newGame: 'Новая игра', undo: 'Отменить ход', language: 'Язык',
    promote: 'Превратить пешку в', queen: 'Ферзь', rook: 'Ладья', bishop: 'Слон', knight: 'Конь', cancel: 'Отмена',
    whiteTone: 'Белые фигуры', blackTone: 'Чёрные фигуры', toneReset: 'Сбросить цвета фигур', capturedPieces: 'Взятые фигуры', coords: 'Координаты', menu: 'Меню', moves: 'Ходы', toMove_w: 'Ход белых.', toMove_b: 'Ход чёрных.', check: 'Шах!',
    thinking: 'Компьютер думает…', win_w: 'Мат. Белые выиграли.', win_b: 'Мат. Чёрные выиграли.', draw: 'Ничья.',
    engineMissing: 'Шахматный движок не найден. Снова выполните «npm install».', engineError: 'Компьютер не смог сделать ход.',
  },
  tr: {
    mode: 'Mod', modeCpu: 'Bilgisayara karşı oyna', modeLocal: 'İki oyuncu, tek ekran',
    color: 'Rengin', white: 'Beyaz', black: 'Siyah', strength: 'Bilgisayar gücü',
    board: 'Tahta', wood: 'Ahşap', marble: 'Mermer', plain: 'Düz', sound: 'Ses',
    camera: 'Kamera görünümü', top: 'Üst', side: 'Yan', newGame: 'Yeni oyun', undo: 'Geri al', language: 'Dil',
    promote: 'Piyonu şuna terfi ettir', queen: 'Vezir', rook: 'Kale', bishop: 'Fil', knight: 'At', cancel: 'İptal',
    whiteTone: 'Beyaz taşlar', blackTone: 'Siyah taşlar', toneReset: 'Taş renklerini sıfırla', capturedPieces: 'Alınan taşlar', coords: 'Koordinatlar', menu: 'Menü', moves: 'Hamleler', toMove_w: 'Sıra beyazda.', toMove_b: 'Sıra siyahta.', check: 'Şah!',
    thinking: 'Bilgisayar düşünüyor…', win_w: 'Şah mat. Beyaz kazandı.', win_b: 'Şah mat. Siyah kazandı.', draw: 'Berabere.',
    engineMissing: 'Satranç motoru bulunamadı. "npm install" komutunu tekrar çalıştırın.', engineError: 'Bilgisayar hamle yapamadı.',
  },
  ja: {
    mode: 'モード', modeCpu: 'コンピュータと対戦', modeLocal: '2人対戦（1画面）',
    color: 'あなたの色', white: '白', black: '黒', strength: 'コンピュータの強さ',
    board: '盤', wood: '木目', marble: '大理石', plain: '無地', sound: 'サウンド',
    camera: 'カメラ視点', top: '上', side: '横', newGame: '新しいゲーム', undo: '元に戻す', language: '言語',
    promote: 'ポーンの昇格先', queen: 'クイーン', rook: 'ルーク', bishop: 'ビショップ', knight: 'ナイト', cancel: 'キャンセル',
    whiteTone: '白の駒', blackTone: '黒の駒', toneReset: '駒の色をリセット', capturedPieces: '取られた駒', coords: '座標', menu: 'メニュー', moves: '指し手', toMove_w: '白の番です。', toMove_b: '黒の番です。', check: 'チェック！',
    thinking: 'コンピュータが考え中…', win_w: 'チェックメイト。白の勝ちです。', win_b: 'チェックメイト。黒の勝ちです。', draw: '引き分けです。',
    engineMissing: 'チェスエンジンが見つかりません。「npm install」を再実行してください。', engineError: 'コンピュータが指せませんでした。',
  },
  zh: {
    mode: '模式', modeCpu: '与电脑对战', modeLocal: '双人同屏对战',
    color: '你的颜色', white: '白方', black: '黑方', strength: '电脑强度',
    board: '棋盘', wood: '木纹', marble: '大理石', plain: '纯色', sound: '声音',
    camera: '视角', top: '俯视', side: '侧视', newGame: '新游戏', undo: '悔棋', language: '语言',
    promote: '兵升变为', queen: '后', rook: '车', bishop: '象', knight: '马', cancel: '取消',
    whiteTone: '白方棋子', blackTone: '黑方棋子', toneReset: '重置棋子颜色', capturedPieces: '被吃的棋子', coords: '坐标', menu: '菜单', moves: '着法', toMove_w: '轮到白方走棋。', toMove_b: '轮到黑方走棋。', check: '将军！',
    thinking: '电脑正在思考…', win_w: '将死。白方获胜。', win_b: '将死。黑方获胜。', draw: '和棋。',
    engineMissing: '未找到国际象棋引擎。请重新运行“npm install”。', engineError: '电脑无法走棋。',
  },
  ko: {
    mode: '모드', modeCpu: '컴퓨터와 대결', modeLocal: '2인 대국 (한 화면)',
    color: '내 색상', white: '백', black: '흑', strength: '컴퓨터 강도',
    board: '체스판', wood: '나무', marble: '대리석', plain: '단색', sound: '소리',
    camera: '카메라 시점', top: '위', side: '옆', newGame: '새 게임', undo: '무르기', language: '언어',
    promote: '폰 승급', queen: '퀸', rook: '룩', bishop: '비숍', knight: '나이트', cancel: '취소',
    whiteTone: '백 기물', blackTone: '흑 기물', toneReset: '기물 색상 초기화', capturedPieces: '잡힌 기물', coords: '좌표', menu: '메뉴', moves: '기보', toMove_w: '백의 차례입니다.', toMove_b: '흑의 차례입니다.', check: '체크!',
    thinking: '컴퓨터가 생각 중…', win_w: '체크메이트. 백이 이겼습니다.', win_b: '체크메이트. 흑이 이겼습니다.', draw: '무승부입니다.',
    engineMissing: '체스 엔진을 찾을 수 없습니다. "npm install"을 다시 실행하세요.', engineError: '컴퓨터가 수를 둘 수 없었습니다.',
  },
};


Object.assign(STRINGS.de, {
  modeFics: 'Online spielen (FICS)', ficsUser: 'FICS-Benutzername (leer = Gast)', ficsPassword: 'Passwort (wird unverschlüsselt gesendet)',
  ficsConnect: 'Verbinden', ficsDisconnect: 'Trennen', ficsMinutes: 'Minuten', ficsIncrement: 'Zeitbonus (s)',
  ficsRated: 'Gewertete Partie', ficsSeek: 'Gegner suchen', resign: 'Aufgeben', offerDraw: 'Remis anbieten/annehmen',
  ficsConnecting: 'Verbinde mit {service} …', ficsConnected: 'Verbunden als {name}.', ficsSeeking: 'Suche Gegner …',
  ficsClosed: 'Verbindung getrennt.', ficsFailed: 'Verbindung fehlgeschlagen.', ficsLoginFailed: 'Anmeldung fehlgeschlagen.',
  ficsGameStart: 'Partie gestartet: {white} gegen {black}.',
});
Object.assign(STRINGS.it, {
  modeFics: 'Gioca online (FICS)', ficsUser: 'Nome utente FICS (vuoto = ospite)', ficsPassword: 'Password (inviata non cifrata)',
  ficsConnect: 'Connetti', ficsDisconnect: 'Disconnetti', ficsMinutes: 'Minuti', ficsIncrement: 'Incremento (s)',
  ficsRated: 'Partita classificata', ficsSeek: 'Cerca avversario', resign: 'Abbandona', offerDraw: 'Offri/accetta patta',
  ficsConnecting: 'Connessione a {service}…', ficsConnected: 'Connesso come {name}.', ficsSeeking: 'Ricerca avversario…',
  ficsClosed: 'Connessione chiusa.', ficsFailed: 'Connessione non riuscita.', ficsLoginFailed: 'Accesso non riuscito.',
  ficsGameStart: 'Partita iniziata: {white} contro {black}.',
});
Object.assign(STRINGS.es, {
  modeFics: 'Jugar en línea (FICS)', ficsUser: 'Usuario de FICS (vacío = invitado)', ficsPassword: 'Contraseña (se envía sin cifrar)',
  ficsConnect: 'Conectar', ficsDisconnect: 'Desconectar', ficsMinutes: 'Minutos', ficsIncrement: 'Incremento (s)',
  ficsRated: 'Partida con puntuación', ficsSeek: 'Buscar rival', resign: 'Abandonar', offerDraw: 'Ofrecer/aceptar tablas',
  ficsConnecting: 'Conectando con {service}…', ficsConnected: 'Conectado como {name}.', ficsSeeking: 'Buscando rival…',
  ficsClosed: 'Conexión cerrada.', ficsFailed: 'Error de conexión.', ficsLoginFailed: 'Error de inicio de sesión.',
  ficsGameStart: 'Partida iniciada: {white} contra {black}.',
});
Object.assign(STRINGS.fr, {
  modeFics: 'Jouer en ligne (FICS)', ficsUser: 'Nom d’utilisateur FICS (vide = invité)', ficsPassword: 'Mot de passe (envoyé sans chiffrement)',
  ficsConnect: 'Se connecter', ficsDisconnect: 'Se déconnecter', ficsMinutes: 'Minutes', ficsIncrement: 'Incrément (s)',
  ficsRated: 'Partie classée', ficsSeek: 'Chercher un adversaire', resign: 'Abandonner', offerDraw: 'Proposer/accepter la nulle',
  ficsConnecting: 'Connexion à {service}…', ficsConnected: 'Connecté en tant que {name}.', ficsSeeking: 'Recherche d’un adversaire…',
  ficsClosed: 'Connexion fermée.', ficsFailed: 'Échec de la connexion.', ficsLoginFailed: 'Échec de l’authentification.',
  ficsGameStart: 'Partie commencée : {white} contre {black}.',
});

Object.assign(STRINGS.de, {
  modeLichess: 'Online spielen (Lichess)', lichessToken: 'Lichess-API-Token', lichessRemember: 'Token auf diesem Gerät merken',
  lichessHint: 'Erstelle unter lichess.org/account/oauth/token einen persönlichen Token mit den Berechtigungen „Play games with the board API“ und, um Spieler herauszufordern, „Create, accept, decline challenges“.',
  lichessGetToken: 'Token erstellen', lichessTokenMissing: 'Bitte gib einen Lichess-API-Token ein.',
  lichessTooFast: 'Lichess erlaubt in Apps nur Rapid und langsamere Partien (geschätzte Dauer mindestens 8 Minuten, z. B. 10+0).',
  lichessDrawOffered: 'Dein Gegner bietet Remis an. Drücke „Remis anbieten/annehmen“, um anzunehmen.',
  whiteWins: 'Weiß gewinnt.', blackWins: 'Schwarz gewinnt.', lichessMate: 'Schachmatt.', lichessResign: 'Aufgabe.',
  lichessTimeout: 'Zeitüberschreitung.', lichessStalemate: 'Patt.', lichessAborted: 'Partie abgebrochen.', lichessOver: 'Partie beendet.',
});
Object.assign(STRINGS.it, {
  modeLichess: 'Gioca online (Lichess)', lichessToken: 'Token API di Lichess', lichessRemember: 'Ricorda il token su questo dispositivo',
  lichessHint: 'Crea un token personale su lichess.org/account/oauth/token con i permessi "Play games with the board API" e, per sfidare giocatori, "Create, accept, decline challenges".',
  lichessGetToken: 'Crea token', lichessTokenMissing: 'Inserisci un token API di Lichess.',
  lichessTooFast: 'Lichess consente nelle app solo partite rapide o più lente (durata stimata di almeno 8 minuti, ad es. 10+0).',
  lichessDrawOffered: 'L’avversario offre la patta. Premi "Offri/accetta patta" per accettare.',
  whiteWins: 'Vince il Bianco.', blackWins: 'Vince il Nero.', lichessMate: 'Scacco matto.', lichessResign: 'Abbandono.',
  lichessTimeout: 'Tempo scaduto.', lichessStalemate: 'Stallo.', lichessAborted: 'Partita interrotta.', lichessOver: 'Partita terminata.',
});
Object.assign(STRINGS.es, {
  modeLichess: 'Jugar en línea (Lichess)', lichessToken: 'Token de API de Lichess', lichessRemember: 'Recordar el token en este dispositivo',
  lichessHint: 'Crea un token personal en lichess.org/account/oauth/token con los permisos "Play games with the board API" y, para retar a jugadores, "Create, accept, decline challenges".',
  lichessGetToken: 'Crear token', lichessTokenMissing: 'Introduce un token de API de Lichess.',
  lichessTooFast: 'Lichess solo permite partidas rápidas o más lentas en apps (duración estimada de al menos 8 minutos, p. ej. 10+0).',
  lichessDrawOffered: 'Tu rival ofrece tablas. Pulsa "Ofrecer/aceptar tablas" para aceptar.',
  whiteWins: 'Ganan las blancas.', blackWins: 'Ganan las negras.', lichessMate: 'Jaque mate.', lichessResign: 'Abandono.',
  lichessTimeout: 'Tiempo agotado.', lichessStalemate: 'Rey ahogado.', lichessAborted: 'Partida abortada.', lichessOver: 'Partida terminada.',
});
Object.assign(STRINGS.fr, {
  modeLichess: 'Jouer en ligne (Lichess)', lichessToken: 'Jeton d’API Lichess', lichessRemember: 'Mémoriser le jeton sur cet appareil',
  lichessHint: 'Créez un jeton personnel sur lichess.org/account/oauth/token avec les autorisations « Play games with the board API » et, pour défier des joueurs, « Create, accept, decline challenges ».',
  lichessGetToken: 'Créer un jeton', lichessTokenMissing: 'Saisissez un jeton d’API Lichess.',
  lichessTooFast: 'Lichess n’autorise dans les applications que les parties rapides ou plus lentes (durée estimée d’au moins 8 minutes, p. ex. 10+0).',
  lichessDrawOffered: 'Votre adversaire propose la nulle. Appuyez sur « Proposer/accepter la nulle » pour accepter.',
  whiteWins: 'Les Blancs gagnent.', blackWins: 'Les Noirs gagnent.', lichessMate: 'Échec et mat.', lichessResign: 'Abandon.',
  lichessTimeout: 'Temps écoulé.', lichessStalemate: 'Pat.', lichessAborted: 'Partie annulée.', lichessOver: 'Partie terminée.',
});

Object.assign(STRINGS.de, { opponentName: 'Name des Gegners (optional)', challenge: 'Spieler herausfordern', challengeSent: 'Herausforderung an {name} gesendet. Warte auf Antwort …', opponentMissing: 'Bitte gib den Benutzernamen des Gegners ein.' });
Object.assign(STRINGS.it, { opponentName: 'Nome utente avversario (facoltativo)', challenge: 'Sfida un giocatore', challengeSent: 'Sfida inviata a {name}. In attesa di risposta…', opponentMissing: 'Inserisci il nome utente dell’avversario.' });
Object.assign(STRINGS.es, { opponentName: 'Usuario del rival (opcional)', challenge: 'Retar a un jugador', challengeSent: 'Desafío enviado a {name}. Esperando respuesta…', opponentMissing: 'Introduce el nombre de usuario del rival.' });
Object.assign(STRINGS.fr, { opponentName: 'Nom d’utilisateur de l’adversaire (facultatif)', challenge: 'Défier un joueur', challengeSent: 'Défi envoyé à {name}. En attente d’une réponse…', opponentMissing: 'Saisissez le nom d’utilisateur de l’adversaire.' });

Object.assign(STRINGS.de, { linkCopied: 'Der Browser konnte nicht geöffnet werden. Der Link wurde in die Zwischenablage kopiert.' });
Object.assign(STRINGS.it, { linkCopied: 'Impossibile aprire il browser. Il link è stato copiato negli appunti.' });
Object.assign(STRINGS.es, { linkCopied: 'No se pudo abrir el navegador. El enlace se copió al portapapeles.' });
Object.assign(STRINGS.fr, { linkCopied: 'Impossible d’ouvrir le navigateur. Le lien a été copié dans le presse-papiers.' });

Object.assign(STRINGS.de, { accept: 'Annehmen', decline: 'Ablehnen', challengeRated: '{name} fordert dich heraus ({tc}, gewertet).', challengeCasual: '{name} fordert dich heraus ({tc}, ungewertet).' });
Object.assign(STRINGS.it, { accept: 'Accetta', decline: 'Rifiuta', challengeRated: '{name} ti sfida ({tc}, classificata).', challengeCasual: '{name} ti sfida ({tc}, amichevole).' });
Object.assign(STRINGS.es, { accept: 'Aceptar', decline: 'Rechazar', challengeRated: '{name} te reta ({tc}, con puntuación).', challengeCasual: '{name} te reta ({tc}, amistosa).' });
Object.assign(STRINGS.fr, { accept: 'Accepter', decline: 'Refuser', challengeRated: '{name} vous défie ({tc}, classée).', challengeCasual: '{name} vous défie ({tc}, amicale).' });

Object.assign(STRINGS.de, { resizeMenu: 'Menügröße ändern (Doppelklick zum Zurücksetzen)' });
Object.assign(STRINGS.it, { resizeMenu: 'Ridimensiona il menu (doppio clic per ripristinare)' });
Object.assign(STRINGS.es, { resizeMenu: 'Cambiar tamaño del menú (doble clic para restablecer)' });
Object.assign(STRINGS.fr, { resizeMenu: 'Redimensionner le menu (double-clic pour réinitialiser)' });

Object.assign(STRINGS.de, { celebrations: 'Sieg-/Niederlage-Animationen', youWin: 'Du hast gewonnen!', winSub: 'Glückwunsch – gut gespielt!', loseTitle: 'Gute Partie!', loseSub: 'Diesmal hat es nicht gereicht. Bereit für eine Revanche?', drawTitle: 'Remis', drawSub: 'Von beiden Seiten gut gespielt.', playAgain: 'Nochmal spielen', closeLabel: 'Schließen' });
Object.assign(STRINGS.it, { celebrations: 'Animazioni di vittoria/sconfitta', youWin: 'Hai vinto!', winSub: 'Complimenti – ben giocata!', loseTitle: 'Bella partita!', loseSub: 'Stavolta non è bastato. Pronto per la rivincita?', drawTitle: 'Patta', drawSub: 'Ben giocata da entrambe le parti.', playAgain: 'Gioca ancora', closeLabel: 'Chiudi' });
Object.assign(STRINGS.es, { celebrations: 'Animaciones de victoria/derrota', youWin: '¡Has ganado!', winSub: 'Enhorabuena, ¡bien jugado!', loseTitle: '¡Buena partida!', loseSub: 'Esta vez no ha podido ser. ¿Listo para la revancha?', drawTitle: 'Tablas', drawSub: 'Bien jugado por ambos.', playAgain: 'Jugar de nuevo', closeLabel: 'Cerrar' });
Object.assign(STRINGS.fr, { celebrations: 'Animations de victoire/défaite', youWin: 'Vous avez gagné !', winSub: 'Félicitations, bien joué !', loseTitle: 'Belle partie !', loseSub: 'Pas cette fois. Prêt pour la revanche ?', drawTitle: 'Partie nulle', drawSub: 'Bien joué des deux côtés.', playAgain: 'Rejouer', closeLabel: 'Fermer' });

// Piece letters in move notation (order K, Q, R, B, N) for languages that use their own.
const PIECE_LETTERS: Partial<Record<Lang, string[]>> = {
  de: ['K', 'D', 'T', 'L', 'S'], fr: ['R', 'D', 'T', 'F', 'C'], it: ['R', 'D', 'T', 'A', 'C'],
  es: ['R', 'D', 'T', 'A', 'C'], pt: ['R', 'D', 'T', 'B', 'C'], nl: ['K', 'D', 'T', 'L', 'P'],
  pl: ['K', 'H', 'W', 'G', 'S'], ru: ['Кр', 'Ф', 'Л', 'С', 'К'],
};

let current: Lang = 'en';

export const t = (k: Key): string => STRINGS[current][k] ?? en[k];
export const tf = (k: Key, vars: Record<string, string>) => t(k).replace(/\{(\w+)\}/g, (_, n: string) => vars[n] ?? '');
export const getLanguage = () => current;
export const setLanguage = (l: Lang) => { current = l; document.documentElement.lang = l; };

export function detectLanguage(): Lang {
  const tags = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of tags) {
    const code = tag.toLowerCase().split('-')[0];
    if (code in LANGUAGES) return code as Lang;
  }
  return 'en';
}

export function localizeSan(san: string): string {
  const letters = PIECE_LETTERS[current];
  return letters ? san.replace(/[KQRBN]/g, (c) => letters['KQRBN'.indexOf(c)]) : san;
}

export function applyTranslations() {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n as Key)));
  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => (el.title = t(el.dataset.i18nTitle as Key)));
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria as Key)));
}
