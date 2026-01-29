import Administration from './pages/Administration';
import Affaires from './pages/Affaires';
import Annuaire from './pages/Annuaire';
import Auditions from './pages/Auditions';
import CodePenal from './pages/CodePenal';
import ComptesMDT from './pages/ComptesMDT';
import Condamnations from './pages/Condamnations';
import Dashboard from './pages/Dashboard';
import DecisionsJudiciaires from './pages/DecisionsJudiciaires';
import Detention from './pages/Detention';
import Dispatch from './pages/Dispatch';
import Entreprises from './pages/Entreprises';
import EspaceAvocat from './pages/EspaceAvocat';
import HistoriqueJudiciaire from './pages/HistoriqueJudiciaire';
import HistoriqueLogs from './pages/HistoriqueLogs';
import Individus from './pages/Individus';
import Inscription from './pages/Inscription';
import MDT from './pages/MDT';
import Mandats from './pages/Mandats';
import Messagerie from './pages/Messagerie';
import PanelDD from './pages/PanelDD';
import PanelGND from './pages/PanelGND';
import PanelProcureur from './pages/PanelProcureur';
import Plaintes from './pages/Plaintes';
import Preuves from './pages/Preuves';
import Profil from './pages/Profil';
import Rapports from './pages/Rapports';
import Vehicules from './pages/Vehicules';
import PanelJuge from './pages/PanelJuge';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Administration": Administration,
    "Affaires": Affaires,
    "Annuaire": Annuaire,
    "Auditions": Auditions,
    "CodePenal": CodePenal,
    "ComptesMDT": ComptesMDT,
    "Condamnations": Condamnations,
    "Dashboard": Dashboard,
    "DecisionsJudiciaires": DecisionsJudiciaires,
    "Detention": Detention,
    "Dispatch": Dispatch,
    "Entreprises": Entreprises,
    "EspaceAvocat": EspaceAvocat,
    "HistoriqueJudiciaire": HistoriqueJudiciaire,
    "HistoriqueLogs": HistoriqueLogs,
    "Individus": Individus,
    "Inscription": Inscription,
    "MDT": MDT,
    "Mandats": Mandats,
    "Messagerie": Messagerie,
    "PanelDD": PanelDD,
    "PanelGND": PanelGND,
    "PanelProcureur": PanelProcureur,
    "Plaintes": Plaintes,
    "Preuves": Preuves,
    "Profil": Profil,
    "Rapports": Rapports,
    "Vehicules": Vehicules,
    "PanelJuge": PanelJuge,
}

export const pagesConfig = {
    mainPage: "MDT",
    Pages: PAGES,
    Layout: __Layout,
};