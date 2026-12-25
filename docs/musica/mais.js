// Segunda leva de músicas prontas (25/12/2026). Cada linha: id Título|Artista
const G = {
'br:rock': `YfVg-B5WrEM Primeiros Erros|Capital Inicial
rOsoehHpOW4 Camila, Camila|Nenhum de Nós
DbbNw3YTEz8 Amor pra Recomeçar|Frejat
blIlWZkh5io Bete Balanço|Barão Vermelho
I29JUuotXG4 Epitáfio|Titãs
nMdjjNfIz-M Meu Erro|Os Paralamas do Sucesso
tFsou8Szb3M Era um Garoto que Como Eu Amava os Beatles e os Rolling Stones|Engenheiros do Hawaii
DRhEueqE7Uw Lugar ao Sol|Charlie Brown Jr.
9s3o85FqiVA Quando o Sol Se For|Detonautas
nXLyy2ALJE4 À Sua Maneira|Capital Inicial
18nFH23iXJw Tédio|Biquini Cavadão
eJtMldxr0lc Ainda É Cedo|Legião Urbana
zv0oB7CfAAc Me Chama|Lobão
QX4ybq3onNc Pintura Íntima|Kid Abelha
dudY4xABKcQ Olhar 43|RPM
RsEeyZNiwUk Um Minuto para o Fim do Mundo|CPM 22
dlMs7c2GSps Papo Reto|Charlie Brown Jr.
JitGoK4d91A Paraíso Proibido|Strike
rh_lqF8kBwc Razões e Emoções|NX Zero
x7WHL-o5tMo Equalize|Pitty
2CnxonDrhdE Será|Legião Urbana
HHNkleVOms0 Apenas Mais uma de Amor|Lulu Santos
bFRBQjBuQmo Malandragem|Cássia Eller
hu_XSw4e9GU Tente Outra Vez|Raul Seixas
BPbCLtBl_g4 Anjos|O Rappa
WjICs-Tkb60 A Mais Pedida|Raimundos
_Jcn10Iiuu4 O Tempo Não Para|Cazuza
juM8luwwMoo Dias Atrás|CPM 22
66PrK9b_WD8 Me Adora|Pitty
Nm8CdzMDH-s Envelheço na Cidade|Ira!
3POrNGHfBsc Enquanto Houver Sol|Titãs
1NDxPTLxcrg O Astronauta de Mármore|Nenhum de Nós
FltzZX30XyY Natasha|Capital Inicial
KnmWg7aEyiE Além do Horizonte|Jota Quest
5RC_buIlexc Eduardo e Mônica|Legião Urbana
fTpgaQNHKwg Infinita Highway|Engenheiros do Hawaii
hfsxcebq5Rc Ideologia|Cazuza
i4PiyTpDX1c Você Não Soube Me Amar|Blitz
WDZpM3Csigc Te Levar Daqui|Charlie Brown Jr.
TJRIZS4Z7Mw Proibida pra Mim|Charlie Brown Jr.
UueCjRrQLM4 Perfeição|Legião Urbana
VJNill3YOcs Nós Vamos Invadir Sua Praia|Ultraje a Rigor
JwpIHP_Py_E Chopis Centis|Mamonas Assassinas
3IKDMDrBVec Tropa de Elite|Tihuana
2m-vthh7s8U Acima do Sol|Skank
PL53fH-x0rw Dois Rios|Skank
v3SQTOZO36E Sutilmente|Skank
4gZZ4I_nGKE Pela Última Vez|NX Zero
XdglM81b4g8 Cedo ou Tarde|NX Zero
g00GIGw04jg Amor Maior|Jota Quest
NeADhPP0G2Q Só Hoje|Jota Quest
h8y-45T_Hak Do Seu Lado|Jota Quest
vH9TKF7C11U Memórias|Pitty
DP3j6hgS4VY Na Sua Estante|Pitty
bZTwKUJDU1M Pontes Indestrutíveis|Charlie Brown Jr.
0dLX40UMUKo Céu Azul|Charlie Brown Jr.
trFdRPqjwyk Lanterna dos Afogados|Os Paralamas do Sucesso
dIuK5nOZb2o Aonde Quer que Eu Vá|Os Paralamas do Sucesso
8PP4EuA9lUg Refrão de Bolero|Engenheiros do Hawaii
RU6UQgo7VZw Pescador de Ilusões|O Rappa
kzjQyKddSYI Minha Alma|O Rappa
eHHoheI5dK0 O Segundo Sol|Cássia Eller
cRoqDFKb17A Palavras ao Vento|Cássia Eller
94ID5XCFniI Você Me Faz Tão Bem|Detonautas
VOLzJfcTqoc Outro Lugar|Detonautas
ezoUemHzHno Carla|LS Jack
Y73opo2RAPE Segredos|Frejat
3kqeIkCVVHE Carta aos Missionários|Biquini Cavadão`,
'br:sertanejo': `B9Mi1-qn_PQ Apelido Carinhoso|Gusttavo Lima
_y9OCAzcJVw Inventor dos Amores|Gusttavo Lima
_Ydy_H8t3n8 Paredes|Jorge & Mateus
iTsyDiyOF7o Deixaria Tudo|João Bosco & Vinícius
Oyja5KiSrNU Logo Eu|Jorge & Mateus
gmvFLIuVAbA Suíte 14|Henrique & Diego
5YIK4b7fNeo Cem Mil|Gusttavo Lima
GxKRAB070zQ 60 Segundos|Gusttavo Lima
ReHyj-ATKgc Raspão|Henrique & Diego
gZBaznnqQpo Tão Feliz|Marcos & Belutti
XzC-DqfiHiY Bom Rapaz|Fernando & Sorocaba
ikb1cXwFr5I Zé da Recaída|Gusttavo Lima
sS2yCCi2Mek Eu Sei de Cor|Marília Mendonça
T5qpGne9x4g Maturidade|Avine Vinny
2iUAbkwfxcY Caso Indefinido|Cristiano Araújo
DURGfr1oh30 Borboletas|Victor & Leo
tqSr19HNPlM Chora, Me Liga|João Bosco & Vinícius
jlQ-TBN1v7k Então Valeu|Fred & Gustavo
nAuM26tkKZY Fui Fiel|Gusttavo Lima
KjheevvQsJs Madri|Fernando & Sorocaba
5WJjh96GpmQ E Essa Boca Aí?|Bruninho & Davi
Z1ZKaR-9Kt4 Balada|Gusttavo Lima
5hnSlCygsTs De Quem É a Culpa?|Marília Mendonça
vuiAcTC8o88 Domingo de Manhã|Marcos & Belutti
rYKOuKaWEjg Notificação Preferida|Zé Neto & Cristiano
jfUZisDHTjA Se Namorar Fosse Bom|Bruninho & Davi
5S6CrDsOKGQ Saudade de Você|Zé Felipe
Jzl_nrTkfIM Medo Bobo|Maiara & Maraisa
mQr7XemLs8s Propaganda|Jorge & Mateus
JFnWGEDZGBk Aquele 1%|Marcos & Belutti
lWmmU2lxWsM Deus e Eu no Sertão|Victor & Leo
WfpRy9LwCb4 Bala de Prata|Fernando & Sorocaba
cgPK3T5ucAg Amigo Apaixonado|Victor & Leo
ynEb1dY--3A Chuva|João Bosco & Vinícius
5r6eYmMru2k Tem Que Ser Você|Victor & Leo
xh3sm0sOqFk Majestade, o Sabiá|Roberta Miranda
0YQwnONzr90 Cê Topa?|Luan Santana
FuQy4PReiSM Largado às Traças|Zé Neto & Cristiano
JPWjJlNtE_w Como Faz com Ela|Marília Mendonça
26Ey7XNS7WE Falando Sério|João Bosco & Vinícius
PAm7JFdDKRw Paga Pau|Fernando & Sorocaba
KHJww5_XGas Quer Casar Comigo?|Bruno & Marrone
GA-LUBBK2yE Pra Não Morrer de Amor|Bruno & Marrone
ESd-2yg08M4 Foi Você Quem Trouxe|Edson & Hudson
J59aIKMCs9c Por Te Amar Assim|Marlon & Maicon
5RIMAD7zzJo Fui Eu|Zezé Di Camargo & Luciano
_KeQymssnH8 Pra Mudar a Minha Vida|Zezé Di Camargo & Luciano
A-alqEBgfXc Como Vai Você|Zezé Di Camargo & Luciano
0epoUQDXtKc Ligação Urbana|Bruno & Marrone
mPh3naJ3w1g Choram as Rosas|Bruno & Marrone
uWX0O8ATY3k Dormi na Praça|Bruno & Marrone`,
'br:pop': `2CPHbEIC6EM Amor I Love You|Marisa Monte
v4k6JgC7UVA Boa Sorte / Good Luck|Vanessa da Mata
HV7QNFkr-SQ Ai, Ai, Ai|Vanessa da Mata
u0ol9HoqOy4 Quem de Nós Dois|Ana Carolina
3rn2N0ZbLEQ É Isso Aí|Ana Carolina e Seu Jorge
a-p3bnk928A Velha Infância|Tribalistas
2GsBx_SmjOI Mina do Condomínio|Seu Jorge
9e_G2NMXBjo Anjo|Kelly Key
OxK_67i-Cd0 Baba|Kelly Key
ZVLS8QneZAM Adoleta|Kelly Key
VaMFuI3ZdqU Minha Timidez|KLB
4IedtotgByk A Dor Desse Amor|KLB
1H2RwnXXovk Não Resisto a Nós Dois|Wanessa Camargo
SK5YTklu5lE O Amor Não Deixa|Wanessa Camargo
umDDzudOyy0 Você Sempre Será|Marjorie Estiano
cpzzZOi7a0s Coisas que Eu Sei|Danni Carlos
PEMo-a8jbFw Que Nem Maré|Jorge Vercillo
RSTIP4KL5Uc Homem-Aranha|Jorge Vercillo
QBMjvGjKnAc Monalisa|Jorge Vercillo
3Ff9Fam7_u4 Desenho de Deus|Armandinho
wxTRwsZlIv4 Semente|Armandinho
x-l4_2883PM Tô Nem Aí|Luka
SBHv4ofaSts A Lenda|Sandy & Junior
_epuf9qn6Ls Olha o Que o Amor Me Faz|Sandy & Junior
hLnr0Tq0Qa0 Papo de Jacaré|P.O. Box`,
'br:funk': `ekg_x8EwCnc Ela Só Pensa em Beijar|MC Leozinho
p70o2XWlZ7A Garota Nota 100|MC Marcinho
nvGcaTGcN5A Quero Te Encontrar|Claudinho & Buchecha
gxBW_mxi3wE Fico Assim Sem Você|Claudinho & Buchecha
IYi--0Yza7k Tudo É Festa|MC Marcinho
LnAJjRflHFE Renata|Latino
zjnxBbGILY0 Festa no Apê|Latino
rdfrVyCYiGM Cerol na Mão|Bonde do Tigrão
x4bcm_TbldA O Baile Todo|Bonde do Tigrão
i6LnUOw26eU Boladona|Tati Quebra Barraco
vlZ9MGgC1NI Rap do Silva|MC Bob Rum
wvy-SBSTTSM Atoladinha|Bola de Fogo
iw7mLsomEqM Eguinha Pocotó|MC Serginho
yr8RyLWB77k Tô Tranquilão|MC Leozinho`,
'br:festa': `h2xU3E6kePw Festa|Ivete Sangalo
OrVFYsc6gAI Quando a Chuva Passar|Ivete Sangalo
IEevYALaBqk Se Eu Não Te Amasse Tanto Assim|Ivete Sangalo
9PMRrt8Wwbw Berimbau Metalizado|Ivete Sangalo
FHtyLsxa1is A Lua Que Eu Te Dei|Ivete Sangalo
9fssCDpJkQg Exttravasa|Babado Novo
bjTlqU2IvZY Insolação do Coração|Babado Novo
-Ksj7C0dW18 Xibom Bombom|As Meninas
bEjaM9GbI6s Vai Sacudir, Vai Abalar|Cheiro de Amor`,
'br:pagode': `P50_TvT0s64 É Tarde Demais|Raça Negra
JAMNI-z8F3w Deus Me Livre|Raça Negra
vic1cSgbNFQ Cheia de Manias|Raça Negra
QKN5Ul32Vi4 Vida Cigana|Raça Negra
ST6P4WLAuVU Maravilha|Raça Negra
wAzwh-7qn60 Mina de Fé|Os Morenos
7KK9l26aqg0 Eu e Você Sempre|Exaltasamba
WclHorHevSo Cartão Postal|Exaltasamba
Zz_73lVgZmg Gamei|Exaltasamba
7K6ttDrwumI Telegrama|Exaltasamba
d9zF-R6j17E Cohab City|Negritude Jr.
SzGqjU9joOM Maneiras|Zeca Pagodinho
XoXmdN3Cu-I Deixa a Vida Me Levar|Zeca Pagodinho
q3AOSht64Ww Farol das Estrelas|Soweto
NPEp0VhDmJI Derê|Soweto
gRW5TdT1T-s Agamamou|Art Popular
MWhLcDN6TUE Pimpolho|Art Popular
ruAsxsGvdI4 Temporal|Art Popular
nxM0b7UwvH4 Morango do Nordeste|Karametade
CVwrF_MRLJg Recado à Minha Amada|Katinguelê
hY7RofX24XE Inaraí|Katinguelê
dmK3xAlYDgY Caçamba|Molejo
yoyOPuy6gfM Dança da Vassoura|Molejo
VvrBtTOoSic Paparico|Molejo
phET4j4xHAA Cilada|Molejo
gMWviDawR00 Domingo|Só Pra Contrariar
4EJXqI-JkOs Essa Tal Liberdade|Só Pra Contrariar
Yu_H1aXSLH0 Que Se Chama Amor|Só Pra Contrariar
uwycBPtK2FY Depois do Prazer|Só Pra Contrariar
9qELg-fYa3c Meu Jeito de Ser|Só Pra Contrariar
LNZ_a5McJAQ Tô Te Filmando|Os Travessos
rqZWdDEnJ8I Vou Te Procurar|Os Travessos
vovQJSAmLLQ Adivinha|Os Travessos`,
'inter:rock': `eVTXPUF4Oz4 In the End|Linkin Park
kXYiU_JCYtU Numb|Linkin Park
3YxaaGgTQYM Bring Me to Life|Evanescence
YlUKcNNmywk Californication|Red Hot Chili Peppers
yKNxeF4KMsY Yellow|Coldplay
k4V3Mo61fJM Fix You|Coldplay
RB-RcX5DS5A The Scientist|Coldplay
1G4isv_Fylg Paradise|Coldplay
vabnZ9-ex7o Come as You Are|Nirvana
8SbUC-UaAxE November Rain|Guns N' Roses
o1tj2zJ2Wvg Welcome to the Jungle|Guns N' Roses
vx2u5uUu3DE It's My Life|Bon Jovi
9BMwcO6_hyA Always|Bon Jovi
tAGnKpE4NCI Nothing Else Matters|Metallica
CD-E-LDc384 Enter Sandman|Metallica
v2AC41dglnM Thunderstruck|AC/DC
pAgnJDJN4VA Back in Black|AC/DC
l482T0yNkeo Highway to Hell|AC/DC
6Ejga4kJUts Zombie|The Cranberries
xwtdhWltSIg Losing My Religion|R.E.M.
XFkzRNyygfk Creep|Radiohead
ujNeHIo7oTE With or Without You|U2
n4RjJKxsamQ Wind of Change|Scorpions
1k8craCGpgs Don't Stop Believin'|Journey
9jK-NcRmVcw The Final Countdown|Europe
NUTGr5t3MoY Basket Case|Green Day
Soa3gO7tL-c Boulevard of Broken Dreams|Green Day
9Ht5RZpzPqw All the Small Things|blink-182
OMOGaugKpzs Every Breath You Take|The Police
0J2QdDbelmY Seven Nation Army|The White Stripes
-tJYN-eG1zk We Will Rock You|Queen
HgzGwKwLmgM Don't Stop Me Now|Queen
f4Mc-NYPHaQ I Want to Break Free|Queen
rY0WxgSXdEE Another One Bites the Dust|Queen
A_MjCqQoLLA Hey Jude|The Beatles
QDYfEBY9NM4 Let It Be|The Beatles
7wtfhZwyrcc Believer|Imagine Dragons
ktvTqknDobU Radioactive|Imagine Dragons
fKopy74weus Thunder|Imagine Dragons
CSvFpBOe8eY Chop Suey!|System of a Down`,
'inter:retro': `FTQbiNvZqaY Africa|Toto
79fzeNUqQbQ Like a Prayer|Madonna
s__rX_WL100 Like a Virgin|Madonna
zpzdgmqIHOQ La Isla Bonita|Madonna
6p-lDYPR2P8 Material Girl|Madonna
sOnqjkJTMaA Thriller|Michael Jackson
h_D3VFfhvs4 Smooth Criminal|Michael Jackson
F2AitTPI5U0 Black or White|Michael Jackson
Sd4SJVsTulc Bad|Michael Jackson
VdQY7BusJNU Time After Time|Cyndi Lauper
pIgZ7gMze7A Wake Me Up Before You Go-Go|Wham!
izGwDsrQ1eQ Careless Whisper|George Michael
eH3giaIzONA I Wanna Dance with Somebody|Whitney Houston
3JWTaaS7LdU I Will Always Love You|Whitney Houston
unfzfe8f9NI Mamma Mia|ABBA
XEjLoHdbVeE Gimme! Gimme! Gimme!|ABBA
6dYWe1c3OyU I Will Survive|Gloria Gaynor
MGzPlbwwnLY How Deep Is Your Love|Bee Gees
aGCdLKXNF3w Everybody Wants to Rule the World|Tears for Fears
Ye7FKc1JQe4 Shout|Tears for Fears
TvnYmWpD_T8 Purple Rain|Prince
ltrMfT4Qz5Y Footloose|Kenny Loggins
oNjQXmoxiQ8 Forever Young|Alphaville
PGNiXGX2nLU You Spin Me Round|Dead or Alive
CdqoNKCCt7A Don't You|Simple Minds
WNIPqafd4As My Heart Will Go On|Céline Dion
XfR9iY5y94s Down Under|Men at Work
2nXGPZaTKik Do You Really Want to Hurt Me|Culture Club
K1b8AhIsSYQ We Built This City|Starship
p3j2NYZ8FKs West End Girls|Pet Shop Boys
41oBGX58n5k I Just Called to Say I Love You|Stevie Wonder
4iwHb189X84 Blue (Da Ba Dee)|Eiffel 65
4psCidaPmDE Lemon Tree|Fool's Garden
tXPwsluDBmo Words|F.R. David
srj9ykjav34 Baby, I Love Your Way|Big Mountain
7YvAYIJSSZY Somebody's Watching Me|Rockwell`,
'inter:pop': `DUT5rEU6pqM Hips Don't Lie|Shakira
weRHyjj34ZE Whenever, Wherever|Shakira
C-u5WLJ9Yk4 Baby One More Time|Britney Spears
LOZuxwVk7TU Toxic|Britney Spears
CduA0TULnow Oops! I Did It Again|Britney Spears
hLQl3WQQoQ0 Someone like You|Adele
YQHsXMglC9A Hello|Adele
8UVNT4wvIGY Somebody That I Used to Know|Gotye
CevxZvSJLk8 Roar|Katy Perry
QGJuMBdaqIw Firework|Katy Perry
2vjPBrBU-TM Chandelier|Sia
bESGLojNYSo Poker Face|Lady Gaga
qrO4YZeyl0I Bad Romance|Lady Gaga
CvBfHwUxHIk Umbrella|Rihanna
lWA2pjMjpBs Diamonds|Rihanna
tg00YEETFzg We Found Love|Rihanna
ViwtNLUqkMY Crazy in Love|Beyoncé
4m1EFMoRFvY Single Ladies|Beyoncé
bnVUHWCynig Halo|Beyoncé
hT_nvWreIhg Counting Stars|OneRepublic
60ItHLz5WEA Faded|Alan Walker
IcrbM1l_BoI Wake Me Up|Avicii
JRfuAukYTKg Titanium|David Guetta e Sia
KQ6zr6kCPj8 Party Rock Anthem|LMFAO
uSD4vsh1zDA I Gotta Feeling|Black Eyed Peas
y6Sxv-sUYtM Happy|Pharrell Williams
nfWlot6h_JM Shake It Off|Taylor Swift
e-ORhEE9VVg Blank Space|Taylor Swift
8xg3vE8Ie_E Love Story|Taylor Swift
DyDfgMOUjCI Bad Guy|Billie Eilish
TUVcZfQe-Kw Levitating|Dua Lipa
oygrmJFKYZY Don't Start Now|Dua Lipa
H5v3kku4y6Q As It Was|Harry Styles
E07s5ZYygMg Watermelon Sugar|Harry Styles
G7KNmW9a75Y Flowers|Miley Cyrus
My2FRPA3Gf8 Wrecking Ball|Miley Cyrus
LjhCEhWiKXk Just the Way You Are|Bruno Mars
SR6iYWJxHqs Grenade|Bruno Mars
e-fA-gBCkj0 Locked Out of Heaven|Bruno Mars
UqyT8IEBkvY 24K Magic|Bruno Mars
34Na4j8AVgA Starboy|The Weeknd
lp-EO5I60KA Thinking Out Loud|Ed Sheeran
2Vv-BfVoq4g Perfect|Ed Sheeran
p47fEXGabaY Livin' la Vida Loca|Ricky Martin
zWaymcVmJ-A Macarena|Los del Río
kIDWgqDBNXA Genie in a Bottle|Christina Aguilera
Eo-KmOd3i7s Bye Bye Bye|NSYNC
PT2_F-1esPk Closer|The Chainsmokers
09R8_2nJtjg Sugar|Maroon 5`,
};
// Onde começar (em segundos) quando a introdução do clipe passa dos 45 s de sempre. Valores aproximados
export const COMECO = { sOnqjkJTMaA: 290, h_D3VFfhvs4: 150, F2AitTPI5U0: 135, oRdxUFDoQe0: 75, '8SbUC-UaAxE': 100, '1G4isv_Fylg': 75, v2AC41dglnM: 75, 'CD-E-LDc384': 75, izGwDsrQ1eQ: 60, '9jK-NcRmVcw': 70, TvnYmWpD_T8: 60, KQ6zr6kCPj8: 100, E8gmARGvPlI: 60, ktvTqknDobU: 75, '1w7OgIMMRc4': 60, lDK9QqIzhwk: 60, '79fzeNUqQbQ': 60 };
export const MAIS = Object.entries(G).flatMap(([k, v]) => v.split('\n').map(x => { const [g, e] = k.split(':'), [t, a] = x.slice(12).split('|'); return { id: x.slice(0, 11), t, a, g, e }; }));
