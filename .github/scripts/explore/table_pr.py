# what each Princeton building is made of (s: its style) and where the survey needs a hand
import math
G=dict(s='gothic'); BR=dict(s='brickgothic'); C=dict(s='colonial'); M=dict(s='modern'); 
def T_(names,d): return {n:dict(d) for n in names}
TABLE={}
TABLE.update(T_(['Buyers Hall','Little Hall','Campbell Hall','Joline Hall','Holder Hall','Hamilton Hall','Madison Hall','Lockhart Hall','Foulke Hall','Henry Hall','Laughlin/1901 Hall','Pyne Hall','Cuyler Hall','Patton Hall','Wright Hall','Walker Hall','1903 Hall','Dillon Gymnasium','Hobey Baker Memorial Ice Rink','Green Hall','20 Washington Road','Dod Hall','36 University Place','A Wing','B Wing','C Wing','D Wing','E Wing','Fisher Hall','McCosh Health Center'],G))
TABLE.update(T_(['Blair Hall'],dict(s='gothic')))
TABLE.update(T_(['McCosh Hall','Dickinson Hall'],dict(s='limegothic')))
TABLE.update(T_(['1879 Hall','Frist Campus Center','Eric and Wendy Schmidt Hall','Eno Hall','Jones Hall','Campus Club','Cap and Gown Club','Cloister Inn','Cannon Dial Elm Club'],BR))
TABLE['Firestone Library']=dict(s='firestone',roof='flat')
TABLE['Princeton University Chapel']=dict(s='limegothic',hand='chapel')
TABLE['Nassau Hall']=dict(s='sandstone',hand='nassau')
TABLE['Whig Hall']=dict(s='temple',hand='temple'); TABLE['Clio Hall']=dict(s='temple',hand='temple')
TABLE['East Pyne Hall']=dict(s='brownstone',roof='pitch'); TABLE['Chancellor Green']=dict(s='brownstone',hand='chancellor')
TABLE['Witherspoon Hall']=dict(s='victorian',roof='pitch'); TABLE['Edwards Hall']=dict(s='victorian',roof='pitch'); TABLE['Brown Hall']=dict(s='palazzo'); TABLE['Prospect House']=dict(s='palazzo',roof='pitch',tan=0.45)
TABLE['Dodge Hall']=dict(s='brownstone',roof='pitch'); TABLE['Murray Theater']=dict(s='brownstone',roof='pitch')
TABLE['Morrison Hall']=dict(s='sandstone',roof='pitch'); TABLE['Stanhope Hall']=dict(s='sandstone',roof='pitch',tan=0.5)
TABLE['Maclean House']=dict(s='colonial',roof='pitch'); TABLE['Henry House']=dict(s='colonial',roof='pitch'); TABLE['Scheide Caldwell House']=dict(s='brick',roof='pitch')
TABLE['Robertson Hall']=dict(s='robertson',hand='robertson'); TABLE['Fine Hall']=dict(s='granite',roof='flat'); TABLE['Jadwin Hall']=dict(s='granite',roof='flat'); TABLE['McDonnell Hall']=dict(s='granite',roof='flat')
TABLE['Lewis Library']=dict(s='steel',roof='flat'); TABLE['Carl Icahn Laboratory']=dict(s='glass',roof='flat'); TABLE['Frick Chemistry Laboratory']=dict(s='glass',roof='flat'); TABLE['Sherrerd Hall']=dict(s='glass',roof='flat')
TABLE['Princeton University Art Museum']=dict(s='aggregate',h=15.5); TABLE['Frist Health Center']=dict(s='brick',h=13)
TABLE['Effron Music Building']=dict(s='limemodern',h=14); TABLE['Wallace Dance Building and Theater']=dict(s='limemodern',h=13); TABLE['Arts Tower']=dict(s='limemodern',h=24,roof='flat')
for n in ['Fu','Hariri','Grousbeck','Mannion','Addy & Aliya Kanji','Kwanza Jones','Jose Enrique Feliciano Hall']: TABLE[n]=dict(s='brickmodern',h=17.5,fl=3.4)
TABLE['Commons']=dict(s='glass',h=9); TABLE['Alexander Hall']=dict()
for n in '12345678': TABLE[n]=dict(s='concrete',roof='flat')
TABLE['New South']=dict(s='concrete',roof='flat'); TABLE['Architecture School']=dict(s='brickmodern',roof='flat'); TABLE['Woolworth Hall']=dict(s='brickmodern')
for n in ['Wallace Hall','Corwin Hall','Bendheim Hall','Bloomberg Hall','Scully Hall','Lewis Thomas Laboratory','Schultz Laboratory','Moffett Laboratory','Wu Hall','Feinberg Hall','Friend Center','Computer Science Building','Bowen Hall','Mudd Library','Peyton Hall','Laura Wooten Hall','Center for Jewish Life','Aaron Burr Hall','Hoyt Lab','F Wing','G Wing','J Wing','Stadium Drive Garage']: TABLE[n]=dict(s='brickmodern')
TABLE['Andlinger Center']=dict(s='brickmodern'); TABLE['Theater Drive Garage']=dict(s='garage',roof='flat'); TABLE['Chambers Street Garage']=dict(s='garage',roof='flat'); TABLE['Spring Street Garage']=dict(s='garage',roof='flat')
TABLE['McCarter Theater Center']=dict(s='gothic'); TABLE['Forbes College']=dict(s='brick'); TABLE['Nassau Presbyterian Church']=dict(s='whitechurch',roof='pitch',tan=0.55)
for n in ['Nassau Inn','Graduate by Hilton Princeton','Ivy Club','Cottage Club','Colonial Club','Quadrangle Club','Tiger Inn','Charter Club','Tower Club','Terrace Club','Prospect House ']: TABLE[n]=dict(s='brick')
TABLE['Tiger Inn']=dict(s='tudor',roof='pitch'); TABLE['Terrace Club']=dict(s='tudor',roof='pitch'); TABLE['Charter Club']=dict(s='colonial'); TABLE['Cap and Gown Club']['roof']='pitch'
TABLE['Wawa']=dict(s='shop'); TABLE['The Kiosk']=dict(drop=True); TABLE['Wyman Cottage']=dict(drop=True)
TABLE['Cogeneration Plant']=dict(s='brickmodern',roof='flat'); TABLE['Chilled Water Plant']=dict(s='brickmodern',roof='flat')
AT=[((-103,-6),dict(s='romanesque',hand='alexander')),   # Richardson Auditorium, not the seminary's hall of the same name
    ((126,-534),dict(s='gothic',name='Whitman College'))]   # fieldstone and slate; the map has no name for it
NOPASS={'glass','brickmodern','concrete','shop','house','garage','steel','aggregate','limemodern','robertson','temple','tudor','brick'}
AREAS=[]
def default(b):
    g=b['g']; c=g.centroid; a=g.area
    # Nassau Street runs up to the right at about 20 degrees; the shops stand north of it
    north=c.y-(c.x*0.345)>88
    if north: return dict(s='shop' if a>90 and c.y-(c.x*0.345)<175 and c.x<330 else ('house' if a<420 else 'brick'))
    if a>900: return dict(s='brickmodern')
    if a<420: return dict(s='house')
    return dict(s='brick')
def walk(s,g):
    c=g.centroid
    if s['subclass'] in('sidewalk','crosswalk'): return 1 if s['subclass']=='crosswalk' else 0
    return 0 if c.y>-620 else 1
def trees(t): return t
# ---- fitted by hand to the laser survey ----
F=(165,100); TABLE['Firestone Library'].update(tw=[(F,-19.5,(-42,-3),(-41,30),22.7),(F,-19.5,(-42,-3),(4,26),26.7),(F,-19.5,(-47,-37),(5,16),41.5),(F,-19.5,(-30,-8),(-34,-14),26.2)])
P=(234,-180); TABLE['Prospect House'].update(tw=[(P,-15,(0.2,8.6),(11.7,20.6),18.6,19.4)],h=9.2,pitch=0.42)

for n in ('Holder Hall','Blair Hall','Buyers Hall'): TABLE[n]=dict(TABLE[n],notower=True)
TABLE['Old Graduate College']=dict(s='gothic',roof='pitch',notower=True); TABLE['New Graduate College']=dict(s='brickgothic')
AT[0]=((-103,-40),dict(s='romanesque',hand='alexander'))
TABLE['Fine Hall']['tw']=[((560.6,-335.9),-19.9,(-10.7,10.7),(-10.7,10.7),54.8,55,1),((607,-329),-19.9,(-3,3),(-3,3),19.7)]
CUT=[('Blair Hall',(-129.7,-127.7,204,7.0)),('Buyers Hall',(-129.7,-127.7,204,7.0)),('Old Graduate College',(-444.7,-904.5,161.5,4.7)),('Holder Hall',(-221.8,9.2,155,3.6)),('Blair Hall',(-131,-130.6,204,7.0)),('Buyers Hall',(-131,-130.6,204,7.0))]
RAMP=[(-131,-130.6,204,6.4,[(-9.5,-3.1),(8.8,-3.12),(20.9,-8.25),(24,-8.3)])]
NOWAY=[(-136.6,-141.2,1.2)]
WAYS=[['f',0,5.4,0,[[-126.1,-119.6],[-134.5,-138.5]]],['f',0,9.8,0,[[-134.5,-138.5],[-140.5,-152.0]]]]
