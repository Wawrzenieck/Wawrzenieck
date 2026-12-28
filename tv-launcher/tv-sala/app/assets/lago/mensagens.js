"use strict";
/* The line under the greeting: one per day, the same all day long, changing at midnight.
   Edit freely: [text, reference]; leave the reference "" for a message that isn't a verse. */

var MENSAGENS = [
  ["Este é o dia que o Senhor fez; regozijemo-nos e alegremo-nos nele.", "Salmos 118:24"],
  ["O Senhor é o meu pastor; nada me faltará.", "Salmos 23:1"],
  ["Tudo posso naquele que me fortalece.", "Filipenses 4:13"],
  ["Lembre-se: beba água, respire fundo e viva um dia de cada vez.", ""],
  ["Entrega o teu caminho ao Senhor; confia nele, e ele tudo fará.", "Salmos 37:5"],
  ["As misericórdias do Senhor se renovam a cada manhã; grande é a tua fidelidade.", "Lamentações 3:22-23"],
  ["Não temas, porque eu sou contigo.", "Isaías 41:10"],
  ["Lembre-se: diga hoje a alguém da família o quanto você o ama.", ""],
  ["Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.", "Salmos 119:105"],
  ["Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia.", "Salmos 46:1"],
  ["Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.", "Mateus 11:28"],
  ["Mensagem do dia: gentileza é uma língua que todo mundo entende.", ""],
  ["O amor é paciente, o amor é bondoso.", "1 Coríntios 13:4"],
  ["Confia no Senhor de todo o teu coração, e não te estribes no teu próprio entendimento.", "Provérbios 3:5"],
  ["Sê forte e corajoso; não temas, porque o Senhor, teu Deus, é contigo por onde quer que andares.", "Josué 1:9"],
  ["Lembre-se: gratidão transforma o que temos em suficiente.", ""],
  ["Alegrai-vos sempre no Senhor; outra vez digo: alegrai-vos.", "Filipenses 4:4"],
  ["Lançando sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós.", "1 Pedro 5:7"],
  ["O choro pode durar uma noite, mas a alegria vem pela manhã.", "Salmos 30:5"],
  ["Lembre-se: ligue hoje para alguém de quem você sente saudade.", ""],
  ["Buscai primeiro o Reino de Deus e a sua justiça, e todas estas coisas vos serão acrescentadas.", "Mateus 6:33"],
  ["O Senhor te abençoe e te guarde.", "Números 6:24"],
  ["Os que esperam no Senhor renovarão as suas forças.", "Isaías 40:31"],
  ["Mensagem do dia: o melhor da vida está nas coisas simples.", ""],
  ["Deixo-vos a paz, a minha paz vos dou.", "João 14:27"],
  ["Em tudo dai graças.", "1 Tessalonicenses 5:18"],
  ["O Senhor é a minha luz e a minha salvação; a quem temerei?", "Salmos 27:1"],
  ["Lembre-se: pequenos passos também levam longe.", ""],
  ["Eu e a minha casa serviremos ao Senhor.", "Josué 24:15"],
  ["Sobre tudo isto, revesti-vos de amor, que é o vínculo da perfeição.", "Colossenses 3:14"],
  ["O coração alegre aformoseia o rosto.", "Provérbios 15:13"],
  ["Lembre-se: descansar também faz parte do caminho.", ""],
  ["Sabemos que todas as coisas contribuem juntamente para o bem daqueles que amam a Deus.", "Romanos 8:28"],
  ["A resposta branda desvia o furor.", "Provérbios 15:1"],
  ["Grandes coisas fez o Senhor por nós, e por isso estamos alegres.", "Salmos 126:3"],
  ["Mensagem do dia: sorria, Deus está no controle.", ""],
  ["Perto está o Senhor de todos os que o invocam.", "Salmos 145:18"],
  ["Aquietai-vos e sabei que eu sou Deus.", "Salmos 46:10"],
  ["Bem-aventurados os pacificadores, porque serão chamados filhos de Deus.", "Mateus 5:9"],
  ["Lembre-se: hoje é um bom dia para perdoar e recomeçar.", ""]
];

/** At night (from 21h to 5h) a verse for resting, also one per day. */
var MENSAGENS_NOITE = [
  ["Em paz me deito e logo pego no sono, porque só tu, Senhor, me fazes habitar em segurança.", "Salmos 4:8"],
  ["O Senhor te guardará de todo o mal; ele guardará a tua alma.", "Salmos 121:7"],
  ["Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.", "Mateus 11:28"],
  ["Lembre-se: agradeça pelo dia de hoje antes de dormir.", ""]
];

/** Days that have their own line ("dd/mm"). */
var MENSAGENS_DATAS = {
  "24/12": ["Porque um menino nos nasceu, um filho se nos deu.", "Isaías 9:6"],
  "25/12": ["Na cidade de Davi vos nasceu hoje o Salvador, que é Cristo, o Senhor. Feliz Natal!", "Lucas 2:11"],
  "31/12": ["Até aqui nos ajudou o Senhor.", "1 Samuel 7:12"],
  "01/01": ["Eis que faço novas todas as coisas. Feliz Ano Novo!", "Apocalipse 21:5"]
};
