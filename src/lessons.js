export const systems = [
  { id: 'all', name: '全身總覽', en: 'Full body', icon: 'body', color: '#d4ff77' },
  { id: 'circulation', name: '循環系統', en: 'Cardiovascular', icon: 'heart', color: '#fd8698' },
  { id: 'respiration', name: '呼吸系統', en: 'Respiratory', icon: 'lungs', color: '#83cef8' },
  { id: 'digestion', name: '消化系統', en: 'Digestive', icon: 'stomach', color: '#f3aa7e' },
  { id: 'nerve', name: '神經系統', en: 'Nervous', icon: 'brain', color: '#c1a3fc' },
  { id: 'urinary', name: '泌尿系統', en: 'Urinary', icon: 'kidney', color: '#f5a0c8' },
  { id: 'immune', name: '淋巴與免疫', en: 'Lymphatic', icon: 'shield', color: '#91dbb5' },
];

export const organs = [
  {
    id: 'heart', name: '心臟', en: 'Heart', system: 'circulation', icon: 'heart',
    description: '心臟是一個中空的肌肉器官。它規律地收縮與舒張，將血液送往肺部交換氣體，再送往全身各處。',
    facts: [['位置', '胸腔中央略偏左'], ['主要構造', '兩個心房與兩個心室'], ['運作重點', '瓣膜維持血液單向流動']],
    activity: '觀察心跳', question: '哪一個心室將血液送往全身？', choices: ['右心室', '左心室', '左心房'], answer: 1, explanation: '左心室把含氧血打入主動脈，再分送到全身。',
    source: '19-1-heart-anatomy',
  },
  {
    id: 'lung', name: '肺臟', en: 'Lungs', system: 'respiration', icon: 'lungs',
    description: '肺臟透過肺泡完成氣體交換。吸入的氧氣進入血液，血液中的二氧化碳則進入肺泡，隨呼氣排出。',
    facts: [['位置', '胸腔內，心臟兩側'], ['主要構造', '支氣管、肺泡'], ['運作重點', '橫膈下降時吸氣']],
    activity: '觀察呼吸', question: '氣體主要在哪個構造交換？', choices: ['氣管', '鼻腔', '肺泡'], answer: 2, explanation: '肺泡壁很薄，並有微血管環繞，氧氣和二氧化碳即可在兩者之間擴散。',
    source: '22-2-the-lungs',
  },
  {
    id: 'brain', name: '大腦', en: 'Brain', system: 'nerve', icon: 'brain',
    description: '大腦整合感覺訊息、協調自主動作，也參與記憶、語言與決策。神經訊號透過腦、脊髓和周邊神經傳遞。',
    facts: [['位置', '顱腔內'], ['主要構造', '左右大腦半球'], ['運作重點', '整合感覺並調節行動']],
    activity: '觀察神經傳導', question: '哪個構造與腦共同組成中樞神經系統？', choices: ['脊髓', '周邊神經', '視網膜'], answer: 0, explanation: '中樞神經系統由腦和脊髓組成，負責處理與整合訊息。',
    source: '13-2-the-central-nervous-system',
  },
  {
    id: 'liver', name: '肝臟', en: 'Liver', system: 'digestion', icon: 'stomach',
    description: '肝臟處理從腸道吸收的多種養分、儲存肝醣並製造膽汁。膽汁可以幫助脂肪乳化，讓脂肪更容易被消化。',
    facts: [['位置', '橫膈下方，右上腹為主'], ['主要構造', '肝葉、肝小葉、膽管'], ['運作重點', '代謝、儲存與製造膽汁']],
    activity: '追蹤膽汁流向', question: '哪個器官製造膽汁？', choices: ['膽囊', '肝臟', '胃'], answer: 1, explanation: '肝臟製造膽汁，膽囊儲存並濃縮膽汁。',
    source: '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder',
  },
  {
    id: 'stomach', name: '胃', en: 'Stomach', system: 'digestion', icon: 'stomach',
    description: '胃暫時容納食物，利用肌肉攪拌，並用胃酸和消化酵素開始分解蛋白質。形成的食糜會逐步進入小腸。',
    facts: [['位置', '左上腹，食道與小腸之間'], ['主要構造', '胃底、胃體、幽門'], ['運作重點', '攪拌食物與初步消化蛋白質']],
    activity: '觀察胃蠕動', question: '食糜離開胃後，先進入哪個部位？', choices: ['大腸', '肝臟', '十二指腸'], answer: 2, explanation: '食糜通過幽門，進入小腸的第一段十二指腸。',
    source: '23-4-the-stomach',
  },
  {
    id: 'intestine', name: '小腸', en: 'Small intestine', system: 'digestion', icon: 'stomach',
    description: '小腸接收來自胃的食糜，繼續消化。內壁的絨毛增加表面積，讓多數養分進入血液或淋巴。',
    facts: [['位置', '腹腔中央，大腸環繞其外'], ['主要構造', '十二指腸、空腸、迴腸'], ['運作重點', '消化食物並吸收養分']],
    activity: '追蹤食糜移動', question: '哪個構造增加小腸的吸收表面積？', choices: ['絨毛', '聲帶', '幽門'], answer: 0, explanation: '絨毛及其表面的微絨毛大幅增加小腸的吸收面積。',
    source: '23-5-the-small-and-large-intestines',
  },
  {
    id: 'colon', name: '大腸', en: 'Large intestine', system: 'digestion', icon: 'stomach',
    description: '大腸回收剩餘的水分與電解質，並將殘渣形成糞便。腸道菌群也會利用部分未消化物質。',
    facts: [['位置', '腹腔周緣，接續小腸'], ['主要構造', '盲腸、結腸、直腸'], ['運作重點', '吸收水分並形成糞便']],
    activity: '觀察結腸推進', question: '大腸負責下列哪一項功能？', choices: ['輸送氧氣', '回收水分', '分泌膽汁'], answer: 1, explanation: '大腸回收食物殘渣中剩餘的水分與部分電解質。',
    source: '23-5-the-small-and-large-intestines',
  },
  {
    id: 'pancreas', name: '胰臟', en: 'Pancreas', system: 'digestion', icon: 'stomach',
    description: '胰臟將消化酵素送入小腸。它也會把胰島素與升糖素分泌到血液中，協助調節血糖。',
    facts: [['位置', '上腹部，胃的後方'], ['主要構造', '胰頭、胰體、胰尾、胰島'], ['運作重點', '分泌消化酵素與荷爾蒙']],
    activity: '觀察胰液流向', question: '哪種荷爾蒙能協助降低血糖？', choices: ['胰島素', '升糖素', '褪黑激素'], answer: 0, explanation: '胰島素有助於細胞攝取葡萄糖，讓血糖下降。',
    source: '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder',
  },
  {
    id: 'kidney', name: '腎臟', en: 'Kidneys', system: 'urinary', icon: 'kidney',
    description: '腎臟過濾血液，將部分水分與物質回收，並把廢物和多餘水分形成尿液。尿液沿輸尿管送往膀胱。',
    facts: [['位置', '脊柱兩側、腹腔後方'], ['主要構造', '腎皮質、腎髓質、腎盂'], ['運作重點', '維持水分與電解質平衡']],
    activity: '追蹤尿液流向', question: '尿液透過哪個構造從腎臟到膀胱？', choices: ['尿道', '輸尿管', '腎動脈'], answer: 1, explanation: '輸尿管把尿液帶到膀胱。尿道則將膀胱中的尿液排出體外。',
    source: '25-3-gross-anatomy-of-the-kidney',
  },
  {
    id: 'bladder', name: '膀胱', en: 'Urinary bladder', system: 'urinary', icon: 'kidney',
    description: '膀胱是能伸展的中空肌肉器官，暫時儲存尿液。排尿時，膀胱壁收縮，尿液經尿道離開身體。',
    facts: [['位置', '骨盆腔內'], ['主要構造', '逼尿肌、膀胱頸'], ['運作重點', '儲存並排出尿液']],
    activity: '觀察膀胱收縮', question: '尿液從膀胱經哪個構造排出體外？', choices: ['輸尿管', '腎盂', '尿道'], answer: 2, explanation: '尿道連接膀胱與體外。',
    source: '25-2-gross-anatomy-of-urine-transport',
  },
  {
    id: 'spleen', name: '脾臟', en: 'Spleen', system: 'immune', icon: 'shield',
    description: '脾臟過濾血液，回收老化紅血球的成分，並協助免疫細胞辨識血液中的外來物質。',
    facts: [['位置', '左上腹，胃的外側'], ['主要構造', '紅髓、白髓'], ['運作重點', '過濾血液與參與免疫反應']],
    activity: '觀察血液通過脾臟', question: '哪一項是脾臟的功能？', choices: ['回收老化紅血球', '交換氧氣', '儲存尿液'], answer: 0, explanation: '脾臟的紅髓可移除老化或受損的紅血球。',
    source: '21-1-anatomy-of-the-lymphatic-and-immune-systems',
  },
];

export const textbook = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/';

export const modes = {
  rest: { name: '靜息', bpm: 72, rpm: 14, flow: '5.0' },
  exercise: { name: '運動', bpm: 124, rpm: 25, flow: '10.5' },
};
