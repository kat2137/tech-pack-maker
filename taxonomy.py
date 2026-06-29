ELEMENTS = {
    "pocket": {
        "multiple": True,
        "detect": True,                                  
        "attributes": {
            "type":        {"fill": "vision",    "terms": ["welt", "patch", "slide-in", "chest", "patch with flap", "box pleat", "jetted", "welt with button", "cargo", "jetted with flap"]},
            "topstitched": {"fill": "vision",    "terms": ["yes", "no"]},   
            "flap":        {"fill": "vision",    "terms": ["yes", "no"]},
            "fused":       {"fill": "inference", "terms": ["yes", "no"]},   
        },
    },
    "hood": {
        "multiple": False,
        "detect": True,                                  
        "attributes": {
            "drawstring": {"fill": "vision",    "terms": ["yes", "no"]},
            "lined":      {"fill": "inference", "terms": ["yes", "no"]},     
        },
    },
    "lining":        {"multiple": False, "detect": True, "attributes": {}},   
    "shoulder_pads": {"multiple": False, "detect": True, "attributes": {}},
    "button": {
        "multiple": True,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",    "terms": ["sewn-on", "stud", "snap"]}
        },
    },
    "placket":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",    "terms": ["american", "covered", "concealed", "french", "popover"]},
            "topstitched":              {"fill": "vision",    "terms": ["yes", "no"]},
            "location":                 {"fill": "vision",    "terms": ["front"]},
            "size":                     {"fill": "vision",    "terms": ["full-length", "quarter", "half-length"]}
        }
    },
    "sleeve placket":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",}
        }
    },
    "cuffs":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "types":                    {"fill": "vision",     "terms": ["angled", "rounded", "shotgun", "straight", "zipped", "ribbed", "piped", "frilled", "with ruffle", "strapped", "elasticated", "shirred", "turn-up", "tab", "barrel"]},
            "topstitched":              {"fill": "vision",     "terms": ["yes", "no"]},
            "button-closure":           {"fill": "vision",     "terms": ["yes", "no"]}
        }
    },
    "neckline":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "types":                    {"fill": "vision",       "terms": ["scooped", "halter", "high", "split", "collar", "ribbed", "jabot", "v-neckline","crew", "funnel", "sweetheart", "asymmetric", "cowl", "bandeau", "square", "boat neck", "keyhole", "off-shoulder", "turtleneck"]},
            "neckline facing":          {"fill": "inference",    "terms": ["yes", "no"]},
            "facing finish":            {"fill": "inference",    "terms": ["bagged out into lining", "overlocked", "pin hem", "folded hem", "binding"]},
            "neckline finish":          {"fill": "inference",    "terms": ["facing topstitched", "ribbing with coverstitch", "coverstitch", "binding", "placket", "raw", "frilled"]}
        }
    },
    "collar":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "types":                    {"fill": "vision",      "terms": ["mandarin", "straight", "ribbed", "sailor", "notched", "bib", "jabot", "ruffle trim", "shawl", "funnel", "peter pan", "draped", "johnny", "winged", "necktie"]},
            "fused":                    {"fill": "inference",   "terms": ["yes", "no"]},
            "button-closure":           {"fill": "vision",      "terms": ["single button"]},
            "topstitched":              {"fill": "vision",      "terms": ["yes", "no"]},
            "collar stand":             {"fill": "vision",      "terms": ["yes", "no"]},
            "collar finish":            {"fill": "inference",   "terms": ["bagged out", "bagged out into facing"]}
        }
    },
    "waistband":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "fused":                    {"fill": "inference",   "terms": ["yes", "no"]},
            "topstitched":              {"fill": "vision",      "terms": ["yes", "no"]},
            "waistband facing":         {"fill": "vision",      "terms": ["yes", "no"]},
            "elasticated":              {"fill": "vision",      "terms": ["yes", "no"]},
            "drawstring":               {"fill": "vision",      "terms": ["yes", "no"]},
            "shirred":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "belt loops":               {"fill": "vision",      "terms": ["yes", "no"]}
        }
    },
    "cut":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",      "terms": ["a-line", "boxy", "tailored", "flare", "wide leg", "straight", "bootcut", "slim", "asymmetric", "palazzo", "empire", "peplum", "kimono", "blouson", "bodycon", "sheath", "shift"]},
        }
    },
    "fit":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",      "terms": ["loose", "oversize", "fitted"]}
        }
    },
    "sleeves":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "length":                    {"fill": "vision",       "terms": ["long", "3/4", "short", "sleeveless"]},
            "style":                     {"fill": "vision",       "terms": [ "batwing", "cap", "3-piece", "bishop", "raglan", "bell", "leg-o-mutton", "puff", "normal"]},
            "fit":                       {"fill": "vision",       "terms": ["wide", "fitted", "straight", "voluminous"]},
        }
    },
    "straps":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",        "terms": ["rouleau", "wide"]}
        }
    },
    "garment":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",         "terms": ["jacket", "trouser", "dress", "shirt", "skirt", "blouse", "blazer", "coat", "top", "bodysuit", "waistcoat", "vest top", "tank top", "jumper", "cardigan", "cape", "swimsuit", "bikini top", "brief", "bra", "bralette", "tunic", "parka", "jeans", "shorts", "overalls"]},
            "side":                     {"fill": "vision",         "terms": ["front", "back"]},
            "length":                   {"fill": "vision",         "terms": ["maxi", "midi", "midaxi", "knee-length", "ankle-length", "cropped", "long", "short"]},
            "material":                 {"fill": "inference",      "terms": ["denim", "jersey", "poplin", "woven", "knit", "weft knit", "warp knit", "non-woven", "leather", "hide", "coated", "bonded", "laminated", "quilted", "lace", "mesh", "net", "voile", "chambray", "muslin", "organza", "chiffon", "georgette", "taffeta", "batiste", "lawn", "broadcloth", "canvas", "duck", "calico", "gabardine", "chino", "drill", "herringbone", "houndstooth", "serge", "twill", "satin", "sateen", "charmeuse", "duchesse", "corduroy", "velvet", "velveteen", "velour", "terry", "fleece", "flannel", "tweed", "boucle", "jacquard", "brocade", "damask", "dobby", "seersucker", "ottoman", "crepe", "crepe de chine", "shantung", "dupion", "faille", "gingham", "tartan", "plaid", "single jersey", "interlock", "rib", "double knit", "ponte", "french terry", "loopback", "waffle", "thermal", "pointelle", "intarsia", "cable knit", "ribana", "scuba", "milano", "jacquard knit", "power mesh", "tricot", "raschel", "softshell", "hardshell", "ripstop", "taslan", "nylon taffeta", "gore-tex", "microfibre", "neoprene", "wadding", "down", "feather fill", "polyfill", "sherpa", "faux fur", "pu leather", "pleather", "oilcloth", "tarpaulin", "cordura", "chantilly lace", "guipure", "broderie anglaise", "eyelet", "tulle"]}
        }
    }
}
