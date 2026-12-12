"""The ten laws: where each text comes from, the date of the version, and how it numbers its articles."""
A = "https://adala.justice.gov.ma/api/uploads/"
LAWS = {
    "constitution": dict(word="الفصل", ar=("constitution_2011_ar.pdf", "2011-07-29", "https://www.chambredesconseillers.ma/ar/printpdf/71"), fr=("constitution_fr.pdf", "2011-07-29", A + "2024/02/28/costitution-1709118294788.pdf"), count=180),
    "family": dict(word="المادة", ar=("moudawana_2004_ar.pdf", "2021-07-29", "https://cour-constitutionnelle.ma/Documents/Lois/مدونة الأسرة.pdf"), fr=("moudawana_2004_fr.pdf", "2005-10-06", "https://adala.justice.gov.ma/"), count=400),
    "penal": dict(word="الفصل", ar=("penal_ar.pdf", "2024-08-22", A + "2025/03/14/ظـهير شـريف رقم 1.59.413 بالمصادقة على مجموعة القانون الجنائي-1741952873602.pdf"), fr=("penal_fr.pdf", "2023-04-20", A + "2025/01/07/code penal-1736256380053.pdf"), count=612),
    "procedure": dict(word="المادة", ar=("procedure_ar.pdf", "2025-09-08", A + "2026/09/09/ظهير شريف رقم 1.02.255 بتنفيذ القانون رقم 22.01 المتعلق بالم)-1788960852357.pdf"), count=757),
    "contracts": dict(word="الفصل", ar=("doc_ar.pdf", "2021-01-11", "https://www.cour-constitutionnelle.ma/Documents/Lois/قانون الالتزامات والعقود.pdf"), fr=("doc_fr.pdf", "2021-03-18", A + "2024/02/28/Code des Obligations et des Contrats_compressed-1709126934943.pdf"), count=1250),
    "labour": dict(word="المادة", ar=("labour_ar.pdf", "2026-07-16", A + "2026/07/28/ظهير شريف رقم 1.03.194 بتنفيذ القانون رقم 65.99 المتعلق بمدونة الشغل -1785240385771.pdf"), fr=("labour_fr.pdf", "2011-10-26", A + "2024/04/30/code du travail-1714463246806.pdf"), count=589),
    "commerce": dict(word="المادة", ar=("commerce_ar.pdf", "2026-01-29", A + "2026/05/25/ظــهــيــر شــريــف رقــم 1.96.83 بتنفيذ القانون رقم 15.95-1779718527894.pdf"), fr=("commerce_fr.pdf", "2019-12-19", A + "2024/03/01/Code de commerce_compressed-1709282723074.pdf"), count=795),
    "companies": dict(word="المادة", ar=("sarl_ar.pdf", "2024-08-22", A + "2025/12/03/ظهير شريف رقم 1.97.49-1764751267036.pdf"), count=134),
    "shop_lease": dict(word="المادة", ar=("lease_ar.pdf", "2016-08-11", A + "2024/02/07/كراء العقارات والمحلات المخصصة للاستعمال التجاري أو الصناعي أو الحرفي-1707314492701.pdf"), fr=("lease_fr.pdf", "2016-08-11", A + "2024/03/05/Baux des immeubles ou des locaux loués à usage commercial-1709645781229.pdf"), count=38),
    "home_lease": dict(word="المادة", ar=("home_ar2.pdf", "2019-02-21", A + "2026/04/15/ظهير شريف رقم 1.13.111 صادر في-1776242288111.pdf"), count=78),
}
