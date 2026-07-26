ELEMENTS = {
    "pocket": {
        "multiple": True,
        "detect": True,                                  
        "attributes": {
            "present":                  {"fill": "vision",    "terms": ["yes", "no"]},
            "type":                     {"fill": "vision",    "terms": ["welt", "patch", "slide-in", "jewellery", "patch with flap", "box pleat", "jetted", "welt with button", "cargo", "jetted with flap"]},
            "location":                 {"fill": "vision",    "terms": ["front", "back", "chest", "arm"]},
            "topstitched":              {"fill": "vision",    "terms": ["yes", "no"]},   
            "flap":                     {"fill": "vision",    "terms": ["yes", "no"]},
            "fused":                    {"fill": "inference", "terms": ["yes", "no"]},   
        },
    },
    "hood": {
        "multiple": False,
        "detect": True,                                  
        "attributes": {
            "present":                  {"fill": "vision",    "terms": ["yes", "no"]},
            "drawstring":               {"fill": "vision",    "terms": ["yes", "no"]},
            "lined":                    {"fill": "inference", "terms": ["yes", "no"]},     
        },
    },
    "lining":        {"multiple": False, "detect": True, "attributes": {"present":                  {"fill": "vision",          "terms": ["yes", "no"]}, "scope":                    {"fill": "vision",          "terms": ["full", "bodice", "top", "sleeves", "body", "partial", "pocket"]},}},
    "shoulder_pads": {"multiple": False, "detect": True, "attributes": {"present":                  {"fill": "vision",          "terms": ["yes", "no"]},}},
    "button": {
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",    "terms": ["yes", "no"]},
            "type":                     {"fill": "vision",    "terms": ["sewn-on", "stud", "snap", "ring snap", "rivet"]},
            "count":                    {"fill": "vision",    "terms": ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]},
            "buttonholes":              {"fill": "vision",    "terms": ["yes", "no"]},
        },
    },
    "placket":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",    "terms": ["yes", "no"]},
            "type":                     {"fill": "vision",    "terms": ["american", "covered", "concealed", "french", "popover"]},
            "topstitched":              {"fill": "vision",    "terms": ["yes", "no"]},
            "location":                 {"fill": "vision",    "terms": ["front"]},
            "size":                     {"fill": "vision",    "terms": ["full-lenght", "quarter", "half-lenght"]}
        }
    },
    "sleeve placket":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",     "terms": ["yes", "no"]},
            "type":                     {"fill": "vision",}
        }
    },
    "cuffs":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",    "terms": ["yes", "no"]},
            "type":                    {"fill": "vision",     "terms": ["angled", "rounded", "shotgun", "straight", "zipped", "ribbed", "piped", "frilled", "with ruffle", "strapped", "elasticated", "shirred", "turn-up", "tab", "barrel"]},
            "fused":                    {"fill": "inference",  "terms": ["yes", "no"]},
            "topstitched":              {"fill": "vision",     "terms": ["yes", "no"]},
            "button-closure":           {"fill": "vision",     "terms": ["yes", "no"]}
        }
    },
    "neckline":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "type":                    {"fill": "vision",       "terms": ["scooped", "halter", "high", "split", "collar", "ribbed", "jabot", "v-neckline","crew", "funnel", "sweetheart", "assymetric", "cowl", "bandeau", "square", "boat neck", "keyhole", "off-shoulder", "turtleneck"]},
            "neckline facing":          {"fill": "inference",    "terms": ["yes", "no"]},
            "facing finish":            {"fill": "inference",    "terms": ["bagged out into lining", "overlocked", "pin hem", "folded hem", "binding"]},
            "neckline finish":          {"fill": "inference",    "terms": ["facing topstitched", "ribbing with coverstitch", "coverstitch", "binding", "placket", "raw", "frilled"]}
        }
    },
    "collar":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "type":                    {"fill": "vision",      "terms": ["mandarin", "straight", "ribbed", "sailor", "notched", "bib", "jabot", "ruffle trim", "shawl", "funnel", "peter pan", "draped", "johnny", "winged", "necktie"]},
            "fused":                    {"fill": "inference",   "terms": ["yes", "no"]},
            "button-closure":           {"fill": "vision",      "terms": ["single button"]},
            "topstitched":              {"fill": "vision",      "terms": ["yes", "no"]},
            "collar stand":             {"fill": "vision",      "terms": ["yes", "no"]},
            "collar finish":            {"fill": "inference",   "terms": ["bagged out", "bagged out into facing"]}
        }
    },
    "waistband":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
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
        "multiple": False,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",      "terms": ["a-line", "boxy", "tailored", "flare", "wide leg", "straight", "bootcut", "slim", "assymetric", "palazzo", "empire", "peplum", "kimono", "blouson", "bodycon", "sheath", "shift"]},
        }
    },
    "fit":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",      "terms": ["loose", "oversize", "fitted"]}
        }
    },
    "symmetric":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",      "terms": ["yes", "no"]}
        }
    },
    "sleeves":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "present":                   {"fill": "vision",    "terms": ["yes", "no"]},
            "length":                    {"fill": "vision",       "terms": ["long", "3/4", "short", "sleeveless"]},
            "style":                     {"fill": "vision",       "terms": [ "batwing", "cap", "three-piece", "bishop", "raglan", "ruffle", "bell", "leg-o-mutton", "puff", "normal"]},
            "fit":                       {"fill": "vision",       "terms": ["wide", "fitted", "straight", "voluminous", "cocoon", "balloon"]},
        }
    },
    "straps":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",         "terms": ["yes", "no"]},
            "type":                     {"fill": "vision",         "terms": ["rouleau", "wide"]},
            "ring":                     {"fill": "vision",         "terms": ["yes", "no"]},
            "adjustable":               {"fill": "vision",         "terms": ["yes", "no"]},   # if yes -> slider present (slider is hardware/BOM, see notes.md)
        }
    },
    "garment":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "type":                     {"fill": "vision",         "terms": ["jacket", "trouser", "dress", "shirt", "skirt", "blouse", "blazer", "coat", "top", "bodysuit", "waistcoat", "vest top", "tank top", "jumper", "cardigan", "cape", "swimsuit", "bikini top", "brief", "bra", "bralette", "tunic", "parka", "jeans", "shorts", "overalls"]},
            "side":                     {"fill": "vision",         "terms": ["front", "back"]},
            "length":                   {"fill": "vision",         "terms": ["maxi", "midi", "midaxi", "knee-length", "ankle-length", "cropped", "long", "short"]},
            "material":                 {"fill": "inference",      "terms": ["denim", "jersey", "poplin", "leather", "lace", "mesh", "net", "voile", "chambray", "muslin", "organza", "chiffon", "georgette", "taffeta", "batiste", "lawn", "canvas", "calico", "gabardine", "chino", "drill", "herringbone", "houndstooth", "twill", "satin", "sateen", "charmeuse"]},
        }
    },
    "yoke":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",          "terms": ["yes", "no"]},
            "double":                   {"fill": "vision",          "terms": ["yes", "no"]},
            "topstitched":              {"fill": "vision",          "terms": ["yes", "no"]},
        }
    },
    "darts":{
        "multiple": True,
        "detect":   True,
        "attributes": {
            "present":                  {"fill": "vision",          "terms": ["yes", "no"]},
            "placement":                {"fill": "vision",          "terms": ["shoulder", "front", "back", "bust", "diamond", "shoulder"]}
        }
    },
    "hem":{
        "multiple": True,
        "detect":   True,
        "attributes": {
            "present":                 {"fill": "vision",    "terms": ["yes", "no"]},
            "type":                  {"fill": "inference",          "terms": ["blind", "pin", "double folded", "rolled", "folded", "overlocked", "frayed"]},
            "topstitched":             {"fill": "vision",             "terms": ["yes", "no"]},
        }
    },
    "seam":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                 {"fill": "vision",             "terms": ["yes", "no"]},
            "type":                    {"fill": "vision",             "terms": ["flat-felled", "french", "overlocked", "coverstitch", "bound", "plain"]},
            "location":                {"fill": "vision",             "terms": ["side", "shoulder", "center back", "center front", "armhole", "sleeve", "princess", "yoke", "inseam"]},
            "finish":                  {"fill": "vision",             "terms": ["pressed open", "bagged out", "elasticated", "raw"]},
            "topstitched":             {"fill": "vision",             "terms": ["yes", "no"]},
        }
    },
    "zip":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "type":                 {"fill": "inference",              "terms": ["metal", "nylon", "concealed"]},
            "size":                 {"fill": "inference",              "terms": ["3","4", "5", "6", "7", "8", "9", "10"]},
            "fly":                  {"fill": "vision",                 "terms":["yes", "no"]},
            "topstitched":          {"fill": "vision",                 "terms":["yes", "no"]}
        }
    },
    "drawstring": {
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":             {"fill": "vision",                 "terms": ["yes", "no"]},
            "type":                {"fill": "vision",                 "terms": ["cord", "round elastic", "ribbon", "flat elastic"]},
        }
    },
    "eyelet": {
            "multiple": True,
            "detect": True,
            "attributes": {
                "present":             {"fill": "vision",                 "terms": ["yes", "no"]},
                "location":                {"fill": "vision",             "terms": ["back", "front", "side", "neckline", "waistband", "cuffs", "hem"]},
            }
    },
    "lapel":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "type":                     {"fill": "vision",      "terms": ["notched", "shawl", "peak"]},
            "fused":                    {"fill": "inference",   "terms": ["yes", "no"]},
            "topstitched":              {"fill": "vision",      "terms": ["yes", "no"]},
            "finish":                   {"fill": "inference",   "terms": ["bagged out", "bagged out into facing"]},
        }
    },
    "hanger loop":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "location":                 {"fill": "vision",      "terms": ["back", "shoulder seams", "side seams", "waistband"]},
        }
    },
    "facing":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "location":                 {"fill": "vision",      "terms": ["waist", "neckline", "sleeve", "hem", "collar", "lapel"]},
        }
    },
    "cup":{
        "multiple": True,
        "count": 2,                                              # always a pair — fixed quantity, not detected
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
        }
    },
    "channel":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "location":                 {"fill": "vision",      "terms": ["hood", "neckline", "sleeve cuff", "waist", "ankle"]},
        }
    },
    "slit":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "location":                 {"fill": "vision",      "terms": []},
        }
    },
    "ruching":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "location":                 {"fill": "vision",      "terms": ["back", "front", "side", "waist", "bust", "sleeve"]},
        }
    },
    "cape":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "vision",      "terms": ["yes", "no"]},
            "attached":                 {"fill": "vision",      "terms": ["neckline", "shoulder", "collar"]},
        }
    },
    "gusset":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "present":                  {"fill": "inference",   "terms": ["yes", "no"]},
        }
    },
    "backline":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "shape":                    {"fill": "vision",      "terms": ["square", "round", "v-shaped", "twist"]},
            "facing":                   {"fill": "inference",   "terms": ["yes", "no"]},
        }
    },
    "fusing":{
        "multiple": False,
        "detect": True,
        "attributes": {
            "weight":                   {"fill": "inference",   "terms": ["lightweight", "medium weight", "heavy weight"]},
        }
    },
    "edge_finish":{
        "multiple": True,
        "detect": True,
        "attributes": {
            "location":                 {"fill": "vision",      "terms": ["neckline", "armhole", "legline", "backline", "hem", "sleeve opening", "waist", "cuff"]},
            "finish":                   {"fill": "vision",      "terms": ["heat seal", "binding", "overlocked", "coverstitch", "elasticated", "bagged out", "pin hem", "folded", "raw", "rubber elastic"]},
        }
    },
}
