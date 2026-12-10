const { particles } = require('./lib-core.cjs');

const PLACES = ['복도', '마당', '역 플랫폼', '교실', '병원 로비', '시장 골목', '강변', '온실', '지하실', '옥상', '항구', '숲길', '사무실', '체육관', '서점', '주차장', '터널', '다리 위', '카페', '창고'];
const PEOPLE = ['친구', '동생', '형', '선생님', '동료', '이웃', '가족', '낯선 사람', '옛 동창', '간호사'];
const THINGS = ['편지', '열쇠', '사진', '쪽지', '지도', '다이어리', '녹음', '인형', '반지', '명함', '지갑', '휴대폰'];

function pick(list, seq, salt) {
  return list[(seq + salt * 17) % list.length];
}

function combo(seq, salt, list) {
  const a = list.length;
  const idx = (seq * 37 + salt * 91) % (a * a);
  return [list[Math.floor(idx / a)], list[idx % a]];
}

function tailClause(seq, salt, list) {
  return list[(seq * 19 + salt * 43) % list.length];
}

function sceneEscape(seq) {
  const p = pick(PLACES, seq, 1);
  const threats = ['누군가 뒤에서 달려오자', '개가 날 향해 뛰어오자', '불이 번질 것 같아', '쇠소리가 점점 가까워지자', '손이 어깨를 붙잡기 전에', '경보음이 울리자', '문이 닫히기 직전에', '물이 발목까지 차올라', '누군가 이름을 부르자', '그림자가 벽에 커지자'];
  const routes = ['계단 아래로 몸을 숨겼다', '반대편 문으로 뛰어 들어갔다', '차량 사이로 지나갔다', '담장을 넘어 골목으로 달아났다', '창고 안으로 뛰어들었다', '지하통로로 피했다', '난간을 붙잡고 옆 방으로 기어 들어갔다', '비상구 손잡이를 돌렸다', '운동장 펜스를 넘었다', '가방을 던지며 다른 쪽으로 갔다'];
  const tails = ['숨이 가빴다', '발밑이 미끄러웠다', '손이 떨렸다', '등줄기가 식었다', '발이 쉬지 않았다', '주변 소리가 멀어졌다', '가슴이 답답했다', '머리가 지끈했다', '눈앞이 하얘졌다', '어깨가 굳었다', '발목이 삐끗했다', '입술이 마르는 느낌이 들었다'];
  const [t, r] = combo(seq, 2, threats);
  return `${p}에서 ${t} 나는 ${r} ${tailClause(seq, 3, tails)}.`;
}

function sceneBlocked(seq) {
  const p = pick(PLACES, seq, 3);
  const tries = ['나가려 했지만 문이 잠겨', '말하려 했지만 목이 막혀', '버스에 타려 했으나 차단봉이 내려와', '답을 알고도 손이 굳어', '다리를 건너려 했지만 통행이 막혀', '전화하려 했지만 선이 끊겨', '뛰어오르려 했지만 무릎이 굳어', '문을 열려 했지만 손잡이가 떨어져', '짐을 들려 했지만 팔에 힘이 들어가지 않아', '구조 신호를 보내려 했지만 불빛이 나오지 않아'];
  const ends = ['밖에서 기다릴 수밖에 없었다', '한마디도 내보내지 못했다', '탑승하지 못했다', '필기하지 못했다', '돌아섰다', '연결되지 않았다', '움직이지 않았다', '다시 제자리에 섰다', '포기했다', '소리를 내지 못했다'];
  const tails = ['어쩔 수 없었다', '그대로 멈춰 섰다', '결국 포기했다', '몸이 굳었다', '다시 시도하지 못했다', '시간만 흘렀다', '손만 움직였다', '한숨만 나왔다', '다른 길도 막혔다', '발이 떨렸다', '시선만 아래로 갔다', '소리가 들리지 않았다'];
  const [a, b] = combo(seq, 4, tries);
  return `${p}에서 ${a} ${b} ${tailClause(seq, 5, tails)}`;
}

function sceneReunion(seq) {
  const p = pick(PLACES, seq, 5);
  const who = pick(PEOPLE, seq, 6);
  const acts = ['서로 반갑게 포옹했다', '손을 잡고 한참 이야기했다', '안부를 물으며 웃었다', '눈물을 닦고 다시 안았다', '차를 함께 마셨다', '짐을 내려주며 반가워했다', '오래 앉아 이야기했다', '서로 이름을 불렀다', '어깨를 두드리며 인사했다', '함께 걸어 집으로 갔다'];
  const setups = ['오랜만에 마주쳐', '연락이 끊겼던 뒤 다시 만나', '우연히 같은 자리에서', '기다리던 사람이 나타나', '돌아온 사람을 보고', '이름을 불렀더니 돌아서', '문을 두드리고 들어와', '기차에서 내려 플랫폼에서', '멀리서 부르던 사람이 가까이 와', '편지로만 떠올리던 사람이 앞에 서'];
  const moods = ['눈가가 촉촉했다', '웃음이 끊기지 않았다', '오랜 침묵이 깨졌다', '안도감이 들었다', '시간이 빨리 갔다', '손끝이 따뜻했다', '둘 다 말이 많아졌다', '어색함이 사라졌다', '가슴이 덜 답답했다', '눈빛이 부드러워졌다', '옆자리가 편했다', '목소리가 반가웠다'];
  const [s, a] = combo(seq, 7, setups);
  return `${p}에서 ${particles(who, 'with')} ${s} ${a} ${tailClause(seq, 8, moods)}.`;
}

function sceneFarewell(seq) {
  const p = pick(PLACES, seq, 8);
  const who = pick(PEOPLE, seq, 9);
  const acts = ['손을 흔들며 배웅했다', '작별 인사를 하고 혼자 남았다', '마지막으로 인사하고 돌아섰다', '멀어질 때까지 손을 흔들었다', '고맙다고 말하며 헤어졌다', '짐을 들어주고 문 앞에서 인사했다', '안녕이라고 말하고 문을 닫았다', '떠나는 뒤를 오래 바라보았다', '마지막으로 손을 맞잡고 헤어졌다', '더 이상 따라가지 않았다'];
  const setups = ['떠나는', '이사 가는', '출근하는', '기차를 탄', '공항으로 가는', '전학 가는', '휴가를 끝낸', '차에 오른', '짐을 싸 집을 나선', '먼저 떠나기로 한'];
  const moods = ['마음이 허전했다', '주변이 조용해졌다', '손끝이 차가웠다', '눈시울이 붉어졌다', '발걸음이 무거웠다', '한동안 그 자리에 섰다', '입술을 깨물었다', '숨을 고르곤 했다', '뒤돌아보지 못했다', '가슴이 먹먹했다', '시계 소리만 컸다', '빛이 희미해졌다'];
  const [s, a] = combo(seq, 10, setups);
  return `${p}에서 ${s} ${particles(who, 'dative')} ${a} ${tailClause(seq, 11, moods)}.`;
}

function sceneDiscovery(seq) {
  const p = pick(PLACES, seq, 11);
  const thing = pick(THINGS, seq, 12);
  const finds = ['서랍 속에서 꺼내 보았다', '벽지 뒤에서 발견했다', '바닥 판자 아래 찾아냈다', '책장 사이에서 꺼냈다', '화분 밑에서 집어 들었다', '주머니 안에서 만졌다', '창틈에서 꺼냈다', '상자 이중 바닥에서 발견했다', '길가에서 주웠다', '선반 먼지 사이에서 찾았다'];
  const hints = ['잊고 지낸', '처음 보는', '낡은', '젖은', '숨겨진', '빛바랜', '작은', '낯선', '오래된', '꿈에서 보던'];
  const moods = ['손끝이 떨렸다', '숨이 멎었다', '머릿속이 맑아졌다', '가슴이 두근거렸다', '오래된 기억이 떠올랐다', '눈을 의심했다', '조심스럽게 닦았다', '오래 들여다봤다', '느낌이 이상했다', '설명이 안 됐다', '마음이 무거워졌다', '끝이 적혀 있었다'];
  const [f, h] = combo(seq, 13, finds);
  return `${p}에서 ${h} ${particles(thing, 'object')} ${f} ${tailClause(seq, 14, moods)}`;
}

function sceneAgency(seq) {
  const p = pick(PLACES, seq, 14);
  const against = ['안내 방송', '친구의 길', '상사의 지시', '표지판', '자동 결제', '가이드 순서', '정해진 좌석', '제안된 답', '남이 고른 책', '프로그램 추천', '줄 서기', '따라오라는 말', '익숙한 출구', '정문', '남의 템포'];
  const self = ['내가 고른 출구', '내 방향', '내 방식', '내가 기억한 골목', '직접 누른 버튼', '역순으로 걷기', '내가 편한 자리', '내가 쓴 답', '내가 꺼낸 책', '내가 고른 메뉴', '먼저 간 창구', '반대편 통로', '내가 연 옆문', '내 속도', '내가 잡은 손잡이'];
  const acts = ['선택해 실행했다', '택해 나갔다', '골라 앉았다', '고르고 제출했다', '결정해 움직였다', '바꿔 진행했다', '직접 실행했다', '먼저 실행했다'];
  const [a, s] = combo(seq, 15, against);
  const act = pick(acts, seq, 16);
  const moods = ['망설임이 사라졌다', '결심이 섰다', '스스로 책임진 느낌이 들었다', '다행이다 싶었다', '불안이 줄었다', '오히려 편했다', '내 선택이 맞았다', '뒤늦은 자신감이 생겼다', '남의 시선이 덜 신경 쓰였다', '속도가 빨라졌다', '마음이 가벼워졌다', '내 손이 먼저 움직였다'];
  return `${p}에서 ${a} 대신 ${s}를 ${act} ${tailClause(seq, 17, moods)}.`;
}

function sceneNeutral(seq) {
  const p = pick(PLACES, seq, 17);
  const what = ['바람 소리', '하늘 색', '풍경', '불빛', '시계 소리', '바닥 무늬', '온도', '커튼', '차 소리', '조용한 공기', '빛무늬', '먼지', '그림자 길이', '창밖 소리', '천장'];
  const absent = ['추격', '작별', '발견', '막힘', '만남', '도망', '이별', '쫓김', '선택', '전환'];
  const [w, a] = combo(seq, 18, what);
  const detail = seq % 7 === 0 ? ' 창가에 돌이 놓여 있다는 것만 알았다.' : '';
  const moods = ['몸만 그곳에 있었다', '생각은 멀리 갔다', '숨만 고르고 있었다', '시간 감각이 흐려졌다', '손을 움직이지 않았다', '말할 대상이 없었다', '의미를 찾지 않았다', '그냥 서 있었다', '눈만 깜빡였다', '주변과 동떨어진 느낌이었다', '다음 일이 없었다', '잠에서 깬 듯했다'];
  return `${p}에서 ${w}만 남았고 ${a}은 없었다. ${tailClause(seq, 19, moods)}${detail}`;
}

const BUILDERS = {
  escape: sceneEscape,
  blocked: sceneBlocked,
  reunion: sceneReunion,
  farewell: sceneFarewell,
  discovery: sceneDiscovery,
  agency: sceneAgency,
  neutral: sceneNeutral,
};

function sceneSentence(label, seq) {
  return BUILDERS[label](seq);
}

module.exports = { sceneSentence };