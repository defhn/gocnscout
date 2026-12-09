export type ChinaProvinceOption = {
  value: string;
  labelZh: string;
  cities: Array<{ value: string; labelZh: string }>;
};

export const CHINA_PROVINCES: ChinaProvinceOption[] = [
  {
    value: "Guangdong",
    labelZh: "广东省",
    cities: [
      { value: "Shenzhen", labelZh: "深圳市" },
      { value: "Guangzhou", labelZh: "广州市" },
      { value: "Dongguan", labelZh: "东莞市" },
      { value: "Foshan", labelZh: "佛山市" },
      { value: "Zhongshan", labelZh: "中山市" },
      { value: "Zhuhai", labelZh: "珠海市" },
      { value: "Huizhou", labelZh: "惠州市" },
      { value: "Jiangmen", labelZh: "江门市" },
      { value: "Shantou", labelZh: "汕头市" },
      { value: "Chaozhou", labelZh: "潮州市" },
      { value: "Jieyang", labelZh: "揭阳市" },
      { value: "Zhaoqing", labelZh: "肇庆市" },
      { value: "Yangjiang", labelZh: "阳江市" },
    ],
  },
  {
    value: "Zhejiang",
    labelZh: "浙江省",
    cities: [
      { value: "Ningbo", labelZh: "宁波市" },
      { value: "Hangzhou", labelZh: "杭州市" },
      { value: "Wenzhou", labelZh: "温州市" },
      { value: "Yiwu", labelZh: "义乌市" },
      { value: "Jinhua", labelZh: "金华市" },
      { value: "Yongkang", labelZh: "永康市" },
      { value: "Taizhou", labelZh: "台州市" },
      { value: "Shaoxing", labelZh: "绍兴市" },
      { value: "Jiaxing", labelZh: "嘉兴市" },
      { value: "Huzhou", labelZh: "湖州市" },
      { value: "Quzhou", labelZh: "衢州市" },
      { value: "Lishui", labelZh: "丽水市" },
      { value: "Zhoushan", labelZh: "舟山市" },
    ],
  },
  {
    value: "Jiangsu",
    labelZh: "江苏省",
    cities: [
      { value: "Suzhou", labelZh: "苏州市" },
      { value: "Wuxi", labelZh: "无锡市" },
      { value: "Nanjing", labelZh: "南京市" },
      { value: "Changzhou", labelZh: "常州市" },
      { value: "Nantong", labelZh: "南通市" },
      { value: "Yangzhou", labelZh: "扬州市" },
      { value: "Xuzhou", labelZh: "徐州市" },
      { value: "Zhenjiang", labelZh: "镇江市" },
      { value: "Yancheng", labelZh: "盐城市" },
      { value: "Taizhou (Jiangsu)", labelZh: "泰州市" },
      { value: "Lianyungang", labelZh: "连云港市" },
    ],
  },
  {
    value: "Fujian",
    labelZh: "福建省",
    cities: [
      { value: "Xiamen", labelZh: "厦门市" },
      { value: "Quanzhou", labelZh: "泉州市" },
      { value: "Fuzhou", labelZh: "福州市" },
      { value: "Zhangzhou", labelZh: "漳州市" },
      { value: "Putian", labelZh: "莆田市" },
      { value: "Ningde", labelZh: "宁德市" },
    ],
  },
  {
    value: "Shandong",
    labelZh: "山东省",
    cities: [
      { value: "Qingdao", labelZh: "青岛市" },
      { value: "Jinan", labelZh: "济南市" },
      { value: "Yantai", labelZh: "烟台市" },
      { value: "Weifang", labelZh: "潍坊市" },
      { value: "Linyi", labelZh: "临沂市" },
      { value: "Weihai", labelZh: "威海市" },
      { value: "Zibo", labelZh: "淄博市" },
      { value: "Jining", labelZh: "济宁市" },
    ],
  },
  {
    value: "Shanghai",
    labelZh: "上海市",
    cities: [{ value: "Shanghai", labelZh: "上海市" }],
  },
  {
    value: "Beijing",
    labelZh: "北京市",
    cities: [{ value: "Beijing", labelZh: "北京市" }],
  },
  {
    value: "Tianjin",
    labelZh: "天津市",
    cities: [{ value: "Tianjin", labelZh: "天津市" }],
  },
  {
    value: "Chongqing",
    labelZh: "重庆市",
    cities: [{ value: "Chongqing", labelZh: "重庆市" }],
  },
  {
    value: "Hebei",
    labelZh: "河北省",
    cities: [
      { value: "Shijiazhuang", labelZh: "石家庄市" },
      { value: "Baoding", labelZh: "保定市" },
      { value: "Cangzhou", labelZh: "沧州市" },
      { value: "Tangshan", labelZh: "唐山市" },
      { value: "Langfang", labelZh: "廊坊市" },
      { value: "Xingtai", labelZh: "邢台市" },
      { value: "Handan", labelZh: "邯郸市" },
    ],
  },
  {
    value: "Anhui",
    labelZh: "安徽省",
    cities: [
      { value: "Hefei", labelZh: "合肥市" },
      { value: "Wuhu", labelZh: "芜湖市" },
      { value: "Bengbu", labelZh: "蚌埠市" },
      { value: "Chuzhou", labelZh: "滁州市" },
      { value: "Ma'anshan", labelZh: "马鞍山市" },
    ],
  },
  {
    value: "Henan",
    labelZh: "河南省",
    cities: [
      { value: "Zhengzhou", labelZh: "郑州市" },
      { value: "Luoyang", labelZh: "洛阳市" },
      { value: "Xuchang", labelZh: "许昌市" },
      { value: "Xinxiang", labelZh: "新乡市" },
      { value: "Nanyang", labelZh: "南阳市" },
    ],
  },
  {
    value: "Hubei",
    labelZh: "湖北省",
    cities: [
      { value: "Wuhan", labelZh: "武汉市" },
      { value: "Xiangyang", labelZh: "襄阳市" },
      { value: "Yichang", labelZh: "宜昌市" },
      { value: "Huangshi", labelZh: "黄石市" },
    ],
  },
  {
    value: "Hunan",
    labelZh: "湖南省",
    cities: [
      { value: "Changsha", labelZh: "长沙市" },
      { value: "Zhuzhou", labelZh: "株洲市" },
      { value: "Xiangtan", labelZh: "湘潭市" },
      { value: "Hengyang", labelZh: "衡阳市" },
    ],
  },
  {
    value: "Sichuan",
    labelZh: "四川省",
    cities: [
      { value: "Chengdu", labelZh: "成都市" },
      { value: "Mianyang", labelZh: "绵阳市" },
      { value: "Deyang", labelZh: "德阳市" },
      { value: "Yibin", labelZh: "宜宾市" },
    ],
  },
  {
    value: "Jiangxi",
    labelZh: "江西省",
    cities: [
      { value: "Nanchang", labelZh: "南昌市" },
      { value: "Ganzhou", labelZh: "赣州市" },
      { value: "Jiujiang", labelZh: "九江市" },
      { value: "Jingdezhen", labelZh: "景德镇市" },
    ],
  },
  {
    value: "Liaoning",
    labelZh: "辽宁省",
    cities: [
      { value: "Dalian", labelZh: "大连市" },
      { value: "Shenyang", labelZh: "沈阳市" },
      { value: "Anshan", labelZh: "鞍山市" },
      { value: "Yingkou", labelZh: "营口市" },
    ],
  },
  {
    value: "Shaanxi",
    labelZh: "陕西省",
    cities: [
      { value: "Xi'an", labelZh: "西安市" },
      { value: "Baoji", labelZh: "宝鸡市" },
      { value: "Xianyang", labelZh: "咸阳市" },
    ],
  },
  {
    value: "Guangxi",
    labelZh: "广西壮族自治区",
    cities: [
      { value: "Nanning", labelZh: "南宁市" },
      { value: "Liuzhou", labelZh: "柳州市" },
      { value: "Guilin", labelZh: "桂林市" },
    ],
  },
  {
    value: "Shanxi",
    labelZh: "山西省",
    cities: [
      { value: "Taiyuan", labelZh: "太原市" },
      { value: "Datong", labelZh: "大同市" },
    ],
  },
  {
    value: "Jilin",
    labelZh: "吉林省",
    cities: [
      { value: "Changchun", labelZh: "长春市" },
      { value: "Jilin", labelZh: "吉林市" },
    ],
  },
  {
    value: "Heilongjiang",
    labelZh: "黑龙江省",
    cities: [
      { value: "Harbin", labelZh: "哈尔滨市" },
      { value: "Daqing", labelZh: "大庆市" },
    ],
  },
  {
    value: "Yunnan",
    labelZh: "云南省",
    cities: [
      { value: "Kunming", labelZh: "昆明市" },
      { value: "Qujing", labelZh: "曲靖市" },
    ],
  },
  {
    value: "Guizhou",
    labelZh: "贵州省",
    cities: [
      { value: "Guiyang", labelZh: "贵阳市" },
      { value: "Zunyi", labelZh: "遵义市" },
    ],
  },
  {
    value: "Inner Mongolia",
    labelZh: "内蒙古自治区",
    cities: [
      { value: "Hohhot", labelZh: "呼和浩特市" },
      { value: "Baotou", labelZh: "包头市" },
    ],
  },
  {
    value: "Xinjiang",
    labelZh: "新疆维吾尔自治区",
    cities: [{ value: "Urumqi", labelZh: "乌鲁木齐市" }],
  },
  {
    value: "Gansu",
    labelZh: "甘肃省",
    cities: [{ value: "Lanzhou", labelZh: "兰州市" }],
  },
  {
    value: "Hainan",
    labelZh: "海南省",
    cities: [
      { value: "Haikou", labelZh: "海口市" },
      { value: "Sanya", labelZh: "三亚市" },
    ],
  },
  {
    value: "Ningxia",
    labelZh: "宁夏回族自治区",
    cities: [{ value: "Yinchuan", labelZh: "银川市" }],
  },
  {
    value: "Qinghai",
    labelZh: "青海省",
    cities: [{ value: "Xining", labelZh: "西宁市" }],
  },
  {
    value: "Tibet",
    labelZh: "西藏自治区",
    cities: [{ value: "Lhasa", labelZh: "拉萨市" }],
  },
];

export function getCitiesForProvince(provinceValue: string) {
  const matched = CHINA_PROVINCES.find(
    (p) => p.value.toLowerCase() === provinceValue.trim().toLowerCase(),
  );
  return matched?.cities || [];
}
