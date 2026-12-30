import home

MAKERS = dict(home.MAKERS)
for more in ("street", "shops", "signs", "venues", "masks", "city", "sites", "aliens", "caves", "dash", "flats", "folk", "kerbside", "skate"):
    try:
        MAKERS.update(__import__(more).MAKERS)
    except ModuleNotFoundError:
        pass
