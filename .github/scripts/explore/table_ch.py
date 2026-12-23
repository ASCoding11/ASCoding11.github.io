# what each University of Chicago building is made of (s: its style) and where the survey needs a hand
def T_(names,d): return {n:dict(d) for n in names}
TABLE={}
Q=dict(s='chicago',roof='pitch')             # the quadrangles: grey limestone under red tile
F=dict(s='limegothic',roof='flat')           # the same stone with a flat roof behind a parapet: the hospitals
TABLE.update(T_(['Cobb Hall','Gates-Blake Hall','Goodspeed Hall','Classics Building','Wieboldt Hall','Social Science Research Building','Foster Hall','Kelly Hall','Green Hall','Beecher Hall','Haskell Hall','Stuart Hall','Rosenwald Hall','Walker Museum','Swift Hall','Bond Chapel','Kent Chemical Laboratory','Jones Laboratory','Ryerson Laboratory','Eckhart Hall','Snell-Hitchcock Halls','Anatomy','Zoology','Culver','Erman Biology Center','Mandel Hall','Reynolds Club','Hutchinson Commons','Ida Noyes Hall','Bartlett Dining Commons','Saieh Hall for Economics','Institute for the Study of Ancient Cultures Museum','Burton-Judson Courts','Blaine Hall','Belfield Hall','Judd Hall','Crown Family School of Social Work, Policy, and Practice'],Q))
TABLE.update(T_(['Billings','Bobs Roberts','Chicago Lying-In Hospital','Gilman Smith','Goldblatt','Hicks McElwee','Armour','Franklin McLean Research Institute','Abbott Hall','Goldblatt Pavilion','Culver Hall'],F))
TABLE['Harper Memorial Library']=dict(s='chicago',hand='harper'); TABLE['Rockefeller Memorial Chapel']=dict(s='chicago',hand='rockefeller'); TABLE['Cobb Gate']=dict(s='chicago',hand='gate')
TABLE['Joe and Rika Mansueto Library']=dict(s='glass',hand='mansueto'); TABLE['Frederick C. Robie House']=dict(s='brick',hand='robie'); TABLE['Mitchell Tower']=dict(s='chicago',hand='mitchell')
TABLE['Joseph Regenstein Library']=dict(s='regenstein',roof='flat')
TABLE['Edward H. Levi Hall']=dict(s='limegothic',roof='pitch'); TABLE['Pick Hall']=dict(s='regenstein',roof='flat'); TABLE['Searle Chemical Laboratory']=dict(s='regenstein',roof='flat')
TABLE['Henry Hinds Laboratory for Geophysical Sciences']=dict(s='regenstein',roof='flat'); TABLE['Cummings Life Sciences Center']=dict(s='shaft',roof='flat',h=52,tw=[]); TABLE['Biopsychology Science Building']=dict(s='brickmodern',roof='flat')
TABLE['Kersten Physics Teaching Center']=dict(s='limemodern',roof='flat'); TABLE['John Crerar Library']=dict(s='limemodern',roof='flat'); TABLE['Gordon Center for Integrative Science']=dict(s='limemodern',roof='flat')
TABLE['Donnelley Biological Sciences Learning Center']=dict(s='limemodern',roof='flat'); TABLE['Knapp Research Center']=dict(s='limemodern',roof='flat'); TABLE['Greenhouse']=dict(s='glass',roof='flat')
for n in ['Center for Care and Discovery','William Eckhardt Research Center','Knapp Center for Biomedical Discovery','West Campus Combined Utility Plant','Rubenstein Forum','Gordon Parks Arts Hall']: TABLE[n]=dict(s='glass',roof='flat')
TABLE['Center for Care and Discovery'].update(h=57); TABLE['Knapp Center for Biomedical Discovery'].update(h=60); TABLE['West Campus Combined Utility Plant'].update(h=16); TABLE['Rubenstein Forum'].update(h=11,tw=[((345,-322),0,(-14,14),(-9,9),50,51,1)])
for n in ['Duchossois Center for Advanced Medicine','Bernard A. Mitchell Hospital',"Comer Children's Hospital","Wyler Children's Hospital",'Surgery Brain','Peck Pavilion','Rubloff Intensive Care','Carlson','MRI','Kovler','Charles M. Harper Center','Harris School of Public Policy Keller Center','David and Alfred Smart Museum of Art','Cochrane-Woods Art Center','Court Theatre','Ratner Athletic Center','Laboratory Middle School','University High School','Kovler Gymnasium','Sunny Gymnasium','Center for Research Libraries','Edelstone Center','Saieh Hall Annex','High Energy Physics Building']: TABLE[n]=dict(s='limemodern',roof='flat')
TABLE['Duchossois Center for Advanced Medicine'].update(h=33); TABLE["Comer Children's Hospital"].update(h=28); TABLE['Bernard A. Mitchell Hospital'].update(h=30); TABLE['Peck Pavilion'].update(h=33); TABLE['Carlson'].update(h=20)
TABLE['Charles M. Harper Center'].update(h=13)
for n in ['Campus North Residential Commons']: TABLE[n]=dict(s='fins',roof='flat')
for n in ['Medical Campus Parking Garage A','Medical Campus Parking Garage B','Parking/Materials Management','Campus North Parking Garage','Kimbark South Parking Garage','Campus South Parking']: TABLE[n]=dict(s='garage',roof='flat')
TABLE['Kimbark South Parking Garage'].update(h=12); TABLE['Medical Campus Parking Garage B'].update(tw=[])
for n in ['Max Palevsky Commons East','Max Palevsky Commons Central','Max Palevsky Commons West']: TABLE[n]=dict(s='palevsky',roof='flat')
for n in ['Accelerator Building','Michelson Center for Physics','Young Memorial Building','University Press Building','Woodlawn Social Services Center','AT&T Dochester Central Office','Molecular Engineering Modular Offices','High Bay Research Building','UChicago Child Development Center - Drexel','University of Chicago Auto Service Facility','Steam Plant Auxiliary Building']: TABLE[n]=dict(s='brickmodern',roof='flat')
TABLE['Henry Crown Field House']=dict(s='limegothic',roof='pitch',tan=0.45); TABLE['High Bay Research Building'].update(h=11)
TABLE['Laird Bell Law Quadrangle']=dict(s='limemodern',roof='flat'); TABLE['Woodlawn Residential & Dining Commons']=dict(s='fins',h=27); TABLE['Renee Granville-Grossman Residential Commons']=dict(s='palevsky',roof='flat')
TABLE['Logan Center for the Arts']=dict(s='limemodern',roof='flat'); TABLE['The Study at the University of Chicago']=dict(s='brickmodern',h=46); TABLE['1155 East 60th Street']=dict(s='limemodern',roof='flat')
TABLE['International House']=dict(s='chicago',roof='pitch'); TABLE['Quadrangle Club']=dict(s='brick',roof='pitch',tan=0.7); TABLE["UChicago President's Mansion"]=dict(s='brick',roof='pitch'); TABLE['University Bookstore']=dict(s='brick',roof='flat')
TABLE['First Unitarian Church of Chicago']=dict(s='limegothic',roof='pitch'); TABLE['University Church']=dict(s='limegothic',roof='pitch',tan=0.8); TABLE['Hyde Park Union Church']=dict(s='romanesque',roof='pitch'); TABLE["St. Stephen's Church"]=dict(s='limemodern',roof='flat'); TABLE['Augustana Lutheran Church']=dict(s='brickmodern',roof='flat')
TABLE['Disciples Divinity House']=dict(s='limegothic',roof='flat'); TABLE['Neubauer Collegium for Culture and Society (formerly Meadville Lombard Theological School)']=dict(s='limegothic',roof='pitch'); TABLE['Chapin Hall']=dict(s='brick',roof='flat'); TABLE['Chicago Theological Seminary']=dict(s='limemodern',roof='flat'); TABLE['Erna Heller Hall']=dict(s='glass',roof='flat')
TABLE['Midway Plaisance Fieldhouse']=dict(s='brickmodern',roof='flat',tw=[]); TABLE['Medici on 57th']=dict(s='shop',roof='flat'); TABLE['Stagg Field']=dict(s='brickmodern',roof='flat',h=3.6)
for n in ['MRS Facility']: TABLE[n]=dict(drop=True)
for n in ['Psi Upsilon','Phi Gamma Delta House','Phi Delta Theta House','Alpha Delta Phi House','Delta Upsilon House','Calvert House','McGiffert House','Newberger Hillel Center','Alumni House','Midway Studios','Taft House','Stevanovich Center for Financial Mathematics']: TABLE[n]=dict(s='brick')
AT=[]
NOPASS={'glass','brickmodern','concrete','shop','house','garage','steel','aggregate','limemodern','robertson','temple','tudor','brick','greystone','walkup','regenstein','shaft','fins','palevsky'}
AREAS=[]
def default(b):
    g=b['g']; c=g.centroid; a=g.area; k=int(abs(c.x)*7+abs(c.y)*13)%10
    if c.x<120 and c.y>-300 and c.y<600: return dict(s='limegothic' if a<900 else 'limemodern',roof='flat' if a>=900 else None)
    if a<46: return dict(s='walkup',notower=True)                              # garages on the alleys
    if a>380: return dict(s='walkup' if k<7 else 'greystone')                  # three-storey flats
    return dict(s='greystone' if k<3 else 'walkup' if k<6 else 'brick' if k<9 else 'house')
def walk(s,g):
    c=g.centroid
    if -128<c.x<130 and -95<c.y<310 and s['subclass'] not in('sidewalk','crosswalk'): return 0    # the quadrangles are laid with flagstones
    return 1
def trees(t): return [q for q in t if q[2]<28 and not(-338<q[0]<-311 and -352<q[1]<-313) and not(210<q[0]<232 and -53<q[1]<-46)]   # the Logan Center's roofs and Rockefeller Chapel's pinnacles read as treetops
TABLE['Ratner Athletic Center'].update(hand='ratner')

# buildings the map draws as one outline but the survey shows as many: see PARTS in build.py
def I_(x0,x1,y0,y1,**o): return (((737,-40),89.1,(x0-737,x1-737),(y0+40,y1+40)),dict(s='chicago',**o))
PARTS={
    'International House': [I_(722.5,736.5,-30.5,-15.5,h=42.5,named=True,hand='ihouse'),I_(698,718,-28.5,-17,h=24.2,pitch=0.55),I_(718,722.5,-30.2,-17,h=30),I_(736.5,766,-28.5,-16.6,h=30.4,pitch=0.7),I_(766,777.6,-54,-14,h=26.4,pitch=0.85),
        I_(723,735.6,-55,-30.5,h=24.4,pitch=0.64),I_(723,735.6,-67,-55,h=14,pitch=0.6),I_(735.6,759.5,-66.6,-55,h=9.6,pitch=0.55),I_(759.5,766,-66.6,-54,h=15),I_(766,777.6,-67,-54,h=15,pitch=0.62),
        I_(702,718,-55,-28.5,h=8.7,pitch=0.4),I_(703,723,-61,-55,h=8.6),I_(695.5,703,-57.4,-48.4,h=12.4),I_(735.6,741,-55,-28.5,h=6),I_(759.5,766,-54,-28.5,h=6),I_(741,759.5,-55,-50.4,h=6)],
    'Laird Bell Law Quadrangle': [((32,78,-415,-370),dict(s='glass',h=20.6,hand='law')),(None,dict(s='limemodern',roof='flat',named=True))],
    'Logan Center for the Arts': [((-334.5,-314,-349,-316),dict(s='limemodern',h=47,hand='logan')),(None,dict(s='limemodern',roof='flat',named=True))]}
TABLE['Bond Chapel'].update(hand='bond'); TABLE['Charles M. Harper Center'].update(hand='booth')
