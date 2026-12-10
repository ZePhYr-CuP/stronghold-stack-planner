"""Build the V3_1_1 roster from local CN client JSON (see docs/roster.md)."""
import argparse
import json
from pathlib import Path
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path, help='directory containing the extracted CN JSON tables')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1] / 'src' / 'data'
def read(name):
    return json.loads((args.source/(name+'.json')).read_text(encoding='utf8'))
def write(name, obj):
    (root/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n', encoding='utf8')

a=read('activity_table')
v=a['activity']['AUTOCHESS']['act3autochess']['V3_1_1']
characters=read('character_table')
patches=read('char_patch_table')['patchChars']
ranges=read('range_table')
skills=read('skill_table')
bonds=v['bondInfoDict']
bid={k:b['name'] for k,b in bonds.items()}
nonstack={b['name'] for b in bonds.values() if b['noStack']}
job=dict(PIONEER='先锋',WARRIOR='近卫',TANK='重装',SNIPER='狙击',CASTER='术师',MEDIC='医疗',SUPPORT='辅助',SPECIAL='特种')
branch_groups=[
('尖兵 冲锋手 战术家 执旗手 情报官','pioneer charger tactician bearer agent'),
('领主 无畏者 剑豪 强攻手 斗士 术战者 武者 解放者 收割者 重剑手 教官 撼地者 本源近卫','lord fearless sword centurion fighter artsfghter musha librator reaper crusher instructor hammer primguard'),
('铁卫 守护者 铁决者 决战者 驭法铁卫 要塞 哨戒铁卫 本源重装','protector guardian unyield duelist artsprotector fortress shotprotector primprotector'),
('速射手 神射手 炮手 散射手 攻城手 重射手 投掷手 回环射手 支援狙击 猎手','fastshot longrange aoesniper reaperrange siegesniper closerange bombarder loopshooter supportiveranger hunter'),
('中坚术师 扩散术师 链术师 秘术师 阵法术师 驭械术师 轰击术师 本源术师','corecaster splashcaster chain mystic phalanx funnel blastcaster primcaster'),
('医师 群愈师 疗养师 行医 咒愈师 链愈师','physician ringhealer healer wandermedic incantationmedic chainhealer'),
('凝滞师 召唤师 削弱者 护佑者 吟游者 工匠 巫役','slower summoner underminer blessing bard craftsman ritualist'),
('处决者 推击手 钩索师 伏击客 怪杰 行商 陷阱师 傀儡师 炼金师 巡空者','executor pusher hookmaster stalker geek merchant traper dollkeeper alchemist skywalker'),
]
branch={k:n for labels,codes in branch_groups for k,n in zip(codes.split(),labels.split(),strict=True)}
branch.update(counsellor='策士',soulcaster='塑灵术师',watchman='守望者')
legacy='char_4046_ebnhlz:key char_183_skgoat:earth char_1016_agoat2:eyja char_499_kaitou:fold char_332_archet:archet char_4047_pianst:pianst char_140_whitew:lap char_4027_heyak:ho'
branch.update(counsellor='策士',soulcaster='塑灵术师',watchman='守望者')
legacy=dict(x.split(':') for x in legacy.split())
# Original summaries for effects whose semantics do not fit a fixed layer/cap pair.
pending={
'折桠':'下个休整期把乌萨斯的临时层转成固定层，初始最多 2 层、精锐最多 4 层；取决于当时剩余临时层。',
'夏栎':'休整期结束给已激活且累计层数最多的盟约加 1／2 层；整备区也可生效。',
'星源':'休整期结束给已激活且累计层数最多的盟约加 2／4 层；整备区也可生效。',
'镜匠':'休整结束给已激活的附加盟约各加 1 层，精锐可在整备区生效。',
'乌啾':'转入休整期时，每名场上乌萨斯干员可转存 1／2 层临时乌萨斯层；还需要知道临时层余额。',
'旅骨':'休整结束时，按自己及正前方一格干员各自的售出价格，给其已激活盟约加层；精锐取双倍。售价可能受其他特质改变。',
'流明':'战斗结束按我方存活干员数，给激活的伊比利亚和聚合各加 1／2 层每人；静态站位不能确认存活人数。',
'夜莺':'战斗存活人数决定自身已激活盟约的增量，每存活一人加 1／2 层；协防干员不累积层数。',
'涤火杰西卡':'休整结束按场上带装备的干员数，给维多利亚与坚守每人加 2／4 层；本工具不读装备。',
'淬羽赫默':'休整结束结算整备区干员，每人给其已激活盟约增加 1／2 层；布阵不包含整备区。',
'华法琳':'战斗开始赋予正前一格队友叠层特质：开技能为其激活盟约加 1／2 层，回合上限 7／14；不猜开技次数。',
'棘刺':'休整结束用场上全员售价总和叠伊比利亚和奥术，精锐取双倍，回合上限 16／32；实际售价未输入。',
'佩佩':'邻近单位沉睡或眩晕时，自身和身后一格的激活盟约各加 1／2，回合上限 9／18；不从相邻格猜异常次数。',
'凛御银灰':'自身和前一格符合谢拉格／灵巧条件的干员，单场叠层上限提高 75%／150%；本版不合成此修正。',
'薇薇安娜':'共享盟约的其他干员本回合战斗期上限增加 7／14 层；本版不合成此修正。',
'铃兰':'进入休整期时重触发前一格／前两格干员的获得类效果；本版未模拟重触发。',
'塞雷娅':'复制正前方干员的休整结束特质；复制链及结算不算作确定贡献。',
'Mon3tr':'邻近八格队友的单场叠层上限提升 30%／60%；本版不合成此修正。',
'焰尾':'按整备区干员数结算：每人卡西米尔 +2／4、迅捷 +1／2；布阵不包含整备区。',
'阿米娅（医疗）':'战斗中，正前方队友每发生一次叠层，额外增加 1／2 层且不受原上限限制；不猜次数。',
'耀骑士临光':'倒下时从整备区召唤队友；自身与被召唤者给各自激活盟约加 6／12 层，每名干员回合上限 12／24。',
'荒芜拉普兰德':'初始由自身、精锐由所有叙拉古干员在击倒时触发；每次 2／4 层，单场上限 20／40。精锐多人触发不按单人上限合并。',
'塔露拉':'改变乌萨斯盟约的临时层产出：每次符合条件的击倒为 4／6 层，六人档为 6／8 层；不计入固定层。',
}
nonlayer={
'杰克':'攻血提升 25%／50%，按敌方防御与法抗选用伤害类型。',
'蓝毒':'伊比利亚每累计 2／1 层为自己加 1% 攻击。',
'莎草':'开启技能时向正前一格干员提供 2／4 点技力。',
'奥斯塔':'获得时给免费刷新，重复获得可提升次数，最高 3 次。',
'哈洛德':'战斗中，维多利亚与谢拉格的已有层数转化为自身攻击加成；购买叠层另列。',
'承曦格雷伊':'获得时从三种指定装备中拿随机件，初始 1 件、精锐 2 件。',
'宴':'每次休整结束涨 1／2 售价，封顶 3／6。',
'星极':'只须两张同名卡即可合成精锐。',
'瑰盐':'伊比利亚每满 3 层提供 1%／2% 攻击。',
'真理':'购买价格为 1；不产生新增层。',
'铸铁':'出售价格固定为 2／4。',
'车尔尼':'获得时拿 1／2 件莱塔尼亚小鼓，不直接叠层。',
'卡涅利安':'获得时拿 1／2 件迅捷作战粮。',
'海沫':'每次休整结束涨 1／2 售价，封顶 4／8；进阶继承已累计次数。',
'极光':'首次伤害每个敌人时使其寒冷 4／8 秒。',
'耶拉':'获得时拿 1／2 件谢拉格不融冰。',
'圣聆初雪':'范围内冻结事件另为自己回复 1／2 点技力；叠层部分单列。',
'深巡':'部署时按已有阿戈尔层数提升自身和周围四格友方攻速。',
'水灯心':'依据敌方防御和法抗选择伤害类型。',
'吉星':'出售时给一次免费招募；初始招募Ⅰ阶，精锐招募Ⅴ阶。',
'伊桑':'出售时从人数最多的盟约拿一名合格干员，不会抽到自身。',
'历阵锐枪芬':'倒下时调入整备区最右的卡西米尔干员，并缩短整备区再部署时间。',
'凯瑟琳':'获得随机品质的维式重锤。',
'盟约·辅助干员':'攻血提升 20%／40%；这是特殊来源棋子。',
'至简':'买入价格为 1。',
'奥尔佳':'获得时拿 1／2 件乌萨斯呼吸器。',
'诗怀雅':'获得时拿 1／2 枚盟约之币。',
'艾雅法拉':'已有莱塔尼亚与奥术层数提供技力恢复和攻击加成。',
'维伊':'乌萨斯每累计 2／1 层增加自己 1 攻速。',
'温蒂':'出售价格固定为 3／6；本身不直接加层。',
'灵知':'获得时强化下次刷新，至少出现 1／2 名谢拉格干员。',
'归溟幽灵鲨':'自身倒下或切换替身时，周围八格阿戈尔干员获得 5／10 点技力。',
'水月':'以阿戈尔累计层数强化周围四格友军命中时的减速。',
'远牙':'范围内敌人倒下时，为范围内友军及整备区缩短 3／6 秒再部署。',
'玛恩纳':'已有卡西米尔层数提高部署后一段时间的基础攻血。',
'白铁':'进入休整期时把自己携带的装备提升到精锐版本。',
'斥罪':'叙拉古和不屈的已有层数增加自身攻击。',
'山':'按照目标防御和法抗调整伤害类型。',
'异客':'进入休整期时随机获得盟约之币、萨尔贡浓茶等道具。',
'怒潮凛冬':'已有乌萨斯、奇迹层数增加自身技力恢复及攻击。',
'艾丽妮':'伊比利亚每累计 2／1 层为自己加 1% 攻击。',
'歌蕾蒂娅':'进入休整期招募指定阿戈尔干员；初始有同排人数要求。',
'乌尔比安':'部署时按已有阿戈尔层数提升自身和周围四格友方攻击。',
'贝洛内':'叙拉古和突袭的已有层数提升自身攻击。',
'老鲤':'为下一个休整期预留额外 1／2 资金；在整备区也有效。',
'“暴躁铁皮”':'攻血提升 60%／120%；这是特殊来源棋子。',
'克莱门莎':'战斗开始时按阿戈尔已有层数加快敌方侵蚀损伤冷却恢复。',
'酒神':'进入休整期获取 1／2 件随机装备，受调度中心等级限制。',
'真言':'萨尔贡每累计 5 层增加自身 1%／2% 攻击。',
'机械师':'进入休整期招募人数最多盟约的干员；初始要求同排至少三人。',
'蕾缪安':'精准、迅捷每累计 5 层提高自身 1%／2% 攻击。',
'缪尔赛思':'获得时拿 1／2 个变形同构体。',
'伺夜':'另有基于对方防御、法抗切换伤害类型的效果。',
'逻各斯':'已有奥术与远见层数可提高自身攻速；获得时的叠层另列。',
'褐果':'出售后下回合增加 1／2 资金。',
'波登可':'出售后下回合增加 1／2 资金。',
}
def bb(g):
    return {x['key']:(x['valueStr'] if x['valueStr'] is not None else x['value']) for x in (g['blackboard'] or [])}
def rule(scope='none',kind='none',rate=(0,0),pacts=(),trigger='仅提供特质资料',note='',cap=None,**kw):
    return dict(scope=scope,kind=kind,rate=list(rate),pacts=list(pacts),trigger=trigger,note=note,cap=list(cap) if cap is not None else None,**kw)
def normalize(s):
    return re.sub(r'<@[^>]+>|</>', '', s or '')
def make_rules(name,x,y,pacts):
    result=[]
    if name in pending:
        pos='front' if name in {'旅骨','华法琳','凛御银灰','铃兰','塞雷娅','阿米娅（医疗）'} else 'behind' if name=='佩佩' else None
        return [rule(kind='pending',trigger='有额外结算条件',note=pending[name],**({'adjacent':pos} if pos else {}))]
    for key,elite in zip(x,y):
        g,h=(v['garrisonDataDict'][z] for z in (key,elite))
        t,fx=g['eventType'],g['effectType']
        p,q=bb(g),bb(h)
        raw=normalize(g['garrisonDesc'])
        scope={'SERVER_GAIN':'once','SERVER_PREP_START':'entry'}.get(t,'round')
        if '每场战斗' in raw: scope='battle'
        if p.get('bond_add_as_tmp'):scope='temporary'
        def amount(k):return (int(p[k]),int(q[k]))
        def targets(s):return [bid[k] for k in s.split(',') if bid.get(k) and bid[k] not in nonstack]
        show=lambda pacts: '、'.join(pacts)
        if fx in ('SERVER_ADD_BOND','SERVER_ADD_BOND_CHESS_ALL') and t in ('SERVER_GAIN','SERVER_PREP_FIN','SERVER_PREP_START'):
            ps=targets(p['bond']) if p.get('bond') else [b for b in pacts if b not in nonstack]
            trigger={'once':'获得时','entry':'进入下一休整期'}.get(scope,'休整期结束')
            note=(f'{show(ps)}：只在获得时加层，摆上棋盘不算获得。' if scope=='once' else f'{show(ps)}：到指定阶段时为已激活盟约加层。')
            result.append(rule(scope,'once' if scope=='once' else 'fixed',amount('count'),ps,trigger,note))
        elif fx=='SERVER_ADD_BOND_POSITION':
            dir=p['dir']
            result.append(rule(scope,'front',amount('count'),pacts,'进入下一休整期' if scope=='entry' else '休整期结束',
              f'给自身和正{"后" if dir=="behind" else "前"}一格干员的已激活盟约加层；双方有同盟约时，重复结算仍待实测。',adjacent=dir))
        elif fx=='SERVER_ADD_BOND_METHOD' and p.get('add_method') in ('same_row','same_bond_diff_lv'):
            ps=targets(p['bond'])
            row=p['add_method']=='same_row'
            result.append(rule(scope,'row' if row else 'distinct',amount('multi'),ps,'休整期结束',
              f'以{"同一行的场上干员数（含自身）" if row else "场上维多利亚干员覆盖的不同等阶数"}为倍数，增加已激活的{show(ps)}层数。'))
        elif p.get('garrison_type')=='garrison_add_bond' and 'bond_add_count' in p and p.get('bond_type') in ('bond_self','bond_by_id'):
            ps=targets(p['bond_id']) if p.get('bond_id') else [b for b in pacts if b not in nonstack]
            ev=p.get('garrison_event_key')
            trigger={
              'gar_event_useskill':'开启技能','gar_event_onstart':'战斗中部署','gar_event_onstart_inrange':'范围内友方部署',
              'gar_event_enemykilled_inrange':'范围内出现击倒','gar_event_selfkillenemy':'本干员造成击倒',
              'gar_event_enemy_epbreak_inrange':'元素损伤爆发','gar_event_enemy_abflag_inrange':'范围内'+('恐惧' if name=='妮芙' else '冻结'),
              'gar_event_battlestart':'战斗开始','gar_event_selfdead':'倒下或傀儡替换',
            }.get(ev)
            if not trigger:raise ValueError((name,key,ev))
            cap=amount('max_add_count_per_battle') if 'max_add_count_per_battle' in p else None
            note=f'给激活的{show(ps)}加{"临时" if scope=="temporary" else ""}层。'+('只展示规则上限，不预测事件次数。' if cap else '此处只计战斗开始时一次。')
            result.append(rule(scope,'conditional' if cap else 'fixed',amount('bond_add_count'),ps,trigger,note,cap))
        elif fx in ('SERVER_ADD_REFRESH_CNT_MULTIPLIER_BOND_LAYER','SERVER_ADD_BOND_ROUND_COIN_COST','SERVER_ADD_BOND_METHOD','SERVER_GAIN_BOND_LAYER_BY_REFRESH_CNT'):
            ps=targets(p['bond']); method=p.get('add_method')
            rkey,ckey,event={
              'SERVER_ADD_REFRESH_CNT_MULTIPLIER_BOND_LAYER':('multiplier','max_layer','本回合刷新'),
              'SERVER_ADD_BOND_ROUND_COIN_COST':('layer','max','本回合每花 3 资金'),
              'SERVER_GAIN_BOND_LAYER_BY_REFRESH_CNT':('layer','layer','本回合首次主动刷新'),
              'SERVER_ADD_BOND_METHOD':('multi','max','本回合获得新干员' if method!='shoplv' else '调度中心当前等级'),
            }[fx]
            if method=='shoplv':
                result.append(rule('once','once',amount(rkey),ps,'获得时',f'获得时按调度等级的 1／2 倍增加{show(ps)}；摆位不触发。',multiplier=True))
            elif ckey in p and ckey in q:
                result.append(rule('round','conditional',amount(rkey),ps,event,f'按{event}结算{show(ps)}；只展示规则上限。',amount(ckey)))
            else:
                result.append(rule(kind='pending',trigger=event,note=f'{show(ps)}受{event}影响，当前布阵无法推导。'))
        elif fx=='SERVER_ADD_BOND_UPGRADE_LAYER':
            result.append(rule('once','once',amount('count'),targets(p['bond']),'获得时','通过获得触发谢拉格层数，后续触发有递增和上限；摆位不触发。',multiplier=True))
    if name in nonlayer:result.append(rule(note=nonlayer[name],trigger='非叠层特质'))
    if not result:raise ValueError(('trait not classified',name,x))
    return result

def offsets(r):return [[g['col'],-g['row']] for g in ranges[r]['grids']] if r in ranges else None
def make_stats(cid, tmpl, status, default_idx=None):
    c=patches[tmpl] if tmpl else characters[cid]
    phases=[min(int(s['evolvePhase'][-1]),len(c['phases'])-1) for s in status]
    normal=[c['phases'][i]['rangeId'] for i in phases]
    options=[]
    for ix, sk in enumerate(c['skills']):
        if not sk['skillId']:continue
        sk_id=sk['skillId']
        lv=skills[sk_id]['levels']
        active=[int(sk['unlockCond']['phase'][-1])<=i for i in phases]
        custom=a['autoChessData']['skillRangeDict'].get(sk_id)
        ids=[(custom or lv[s['skillLevel']-1]['rangeId']) if ac else None for s,ac in zip(status,active)]
        global_=any(t['charId']==(tmpl or cid) and t['skillIndex']==ix and 'GLOBAL_RANGE_ENEMY' in t['skillTriggerTypes'] for t in a['autoChessData']['skillTriggerDataList'])
        options.append(dict(slot=ix+1,name=lv[0]['name'],rangeIds=ids,ranges=list(map(offsets,ids)),global_=global_ and sk_id=='skchr_agoat2_3',available=active))
    return dict(characterId=tmpl or cid, job=job[c['profession']],branch=branch.get(c['subProfessionId'],''),branchCode=c['subProfessionId'],
                position=c['position'],normalIds=normal,normal=list(map(offsets,normal)),skills=options,defaultSkill=(default_idx+1 if default_idx is not None and default_idx>=0 else None))

entries=[]
for s in v['charShopChessDatas'].values():
    if s['chessType']=='DIY':continue
    x,y=(v['charChessDataDict'][s[k]] for k in ('chessId','goldenChessId'))
    name='阿米娅（医疗）' if s['tmplId'] else characters[s['charId']]['name']
    pacts=[bid[b] for b in x['bondIds']]
    assert pacts and x['bondIds']==y['bondIds']
    rs=make_rules(name,x['garrisonIds'],y['garrisonIds'],pacts)
    slot=legacy.get(s['charId'],s['tmplId'] or s['charId'])
    status=[x['status'],y['status']]
    base=dict(slot=slot,chessId=s['chessId'],tier=s['chessLevel'],pacts=pacts,rule=rs[0],rules=rs,hidden=s['isHidden'])
    stats=make_stats(s['charId'],s['tmplId'],status,s['defaultSkillIndex'])
    entries.append(dict(base,id=slot,name=name,source='preset',portrait=slot,**stats))
    if s['backupCharId']!=s['charId'] or s['backupTmplId']!=s['tmplId']:
        backup=s['backupCharId']
        assert backup
        entries.append(dict(base,id=slot+'-backup',name=characters[backup]['name']+'（替补'+name+'）',source='backup',
           portrait=s['backupTmplId'] or backup,**make_stats(backup,s['backupTmplId'],status,s['backupCharSkillIndex'])))
fixed_ids={r['charId'] for r in v['charShopChessDatas'].values()}
system=set(v['constData']['systemCustomChar'])
for cid,c in sorted(characters.items(),key=lambda x:x[1]['sortIndex']):
    if cid not in system and (not cid.startswith('char_') or cid in fixed_ids or c['rarity']!='TIER_6' or c['isNotObtainable']):continue
    powers={z for obj in [c['mainPower'] or {},*(c['subPower'] or [])] for z in obj.values() if z}
    pacts=[b['name'] for k,b in bonds.items() if powers.intersection(a['autoChessData']['bondInfoDict'][k]['powerIdList'] or [])] or [bid[v['constData']['fallbackBondId']]]
    for tier in (5,6):
        rr=rule(note='自选编队没有预设叠层特质。盟约按客户端势力字段推得，具体对局以游戏为准。',trigger='自选编队')
        entries.append(dict(id=f'{cid}-diy{tier}',slot=cid,tier=tier,pacts=pacts,name=c['name'],source='diy',portrait=cid,
          rule=rr,rules=[rr],hidden=False,**make_stats(cid,None,v['shopCharChessInfoData'][str(tier)])))
# Keep legacy top-of-list order for existing saved lineups, with the larger roster after it.
old=list(legacy.values())
entries.sort(key=lambda o:(old.index(o['id'])-8 if o['id'] in old else 0,o['source']!='preset',o['tier']))
assert len({o['id'] for o in entries})==len(entries)
assert all(o['position'] in ('MELEE','RANGED','ALL') for o in entries)
write('operators.json',entries)
write('pacts.json',{b['name']:b['activeCount'] for b in bonds.values()})
write('pact-meta.json',{b['name']:dict(condition=b['activeConditionTemplate'],seesReserve=b['activeCondition']=='BOARD_AND_DECK',stacks=not b['noStack']) for b in bonds.values()})
from collections import Counter
print(Counter(o['source'] for o in entries))
print('Branches to verify:',sorted({o['branchCode'] for o in entries if not o['branch']}))
print('Missing normal:',[(o['name'],o['normalIds']) for o in entries if None in o['normal']])
