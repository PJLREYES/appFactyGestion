/* Catálogo de la Orden de 29/06/2023 (BOJA núm. 125) · importado de AppLucia V43 sin cambios */
const CB_MEDIDAS = {
  L1: [
    {v:'a', t:'a) Cuota reducida art. 38 ter.1 — primeros 12 meses'},
    {v:'b', t:'b) Discapacidad ≥33 % / VG / víctima terrorismo — meses 13-24'},
    {v:'c', t:'c) Cuota reducida art. 38 ter.2 — meses 13-24 (rdtos < SMI)'},
    {v:'d', t:'d) Bonificación art. 38 bis — reincorporación tras maternidad'}
  ],
  L2: [
    {v:'a', t:'a) Mujer autónoma menor de 35 años'},
    {v:'b', t:'b) Hombre autónomo menor de 30 años'},
    {v:'c', t:'c) Mujer autónoma de 35 años o más'},
    {v:'d', t:'d) Hombre autónomo de 30 años o más'}
  ]
};

const CB_REQUISITOS_L1 = [
  {k:'r_alta_reta',  t:'Alta en RETA (o grupo 1.º REM) a la fecha de presentación de la solicitud', ref:'Art. 4.1.1.º',
   e:'La beneficiaria debe figurar de alta en el Régimen Especial de Trabajadores Autónomos (RETA) o, en su caso, en el grupo 1.º del Régimen Especial del Mar (REM) precisamente en la fecha en que se presenta la solicitud telemática (no antes ni después). Acreditación: Resolución de Alta en RETA emitida por la TGSS y/o informe de Vida Laboral actualizado a la fecha de la solicitud.'},
  {k:'r_andalucia',  t:'Actividad económica/profesional desarrollada en Andalucía con carácter previo a la concesión', ref:'Art. 4.1.2.º',
   e:'La actividad económica o profesional debe ejercerse efectivamente en territorio de la Comunidad Autónoma de Andalucía con anterioridad a la resolución de concesión. Se acredita mediante el modelo 036/037 (alta censal en la AEAT con domicilio fiscal y de actividad en Andalucía) y, cuando proceda, licencia de apertura municipal, contrato de arrendamiento del local o cualquier otro medio que evidencie la radicación material de la actividad.'},
  {k:'r_supuesto',   t:'Encuadrado en alguno de los supuestos de cuota reducida (38 ter.1/.2) o bonificación (38 bis) y haber completado el periodo íntegro', ref:'Art. 4.1.3.º',
   e:'Es imprescindible haberse beneficiado de la cuota reducida (tarifa plana de 80 €/mes del art. 38 ter.1 o .2 LETA) o de la bonificación del art. 38 bis LETA y haber AGOTADO el periodo íntegro (12 meses con posible prórroga de otros 12 si los rendimientos netos del primer año fueron inferiores al SMI anual). Acreditación: certificado emitido por la TGSS de bases de cotización y cuotas devengadas durante todo el periodo bonificado.'},
  {k:'r_no_prohib',  t:'No incurrir en prohibiciones (art. 13.2 LGS y art. 116.2/4/5 TRLGHPJA)', ref:'Art. 4.2',
   e:'La solicitante no debe estar incursa en ninguna de las prohibiciones del art. 13.2 de la Ley 38/2003, General de Subvenciones (condena por delitos contra la Hacienda Pública o la Seguridad Social, declaración de concurso, deudas tributarias o con la SS, etc.) ni en las del art. 116.2/4/5 del Texto Refundido de la LGHP de la Junta de Andalucía. Se cumplimenta mediante declaración responsable incluida en el propio modelo de solicitud y se verifica de oficio mediante consulta interadministrativa.'}
];

const CB_REQUISITOS_L2 = [
  {k:'r_alta_reta',  t:'Alta en RETA (o grupo 1.º REM) a la fecha de presentación de la solicitud', ref:'Art. 5.1.1.º',
   e:'En la Línea 2 (consolidación) la solicitante debe estar de alta en el RETA -o grupo 1.º del REM- en la fecha exacta de presentación de la solicitud. La condición de autónoma debe acreditarse con la Resolución de Alta TGSS y mantenerse durante el control posterior (12 meses ininterrumpidos del art. 21).'},
  {k:'r_cuota_red',  t:'Beneficiaria de la cuota reducida del art. 38 ter.1 Ley 20/2007 (con carácter previo a la resolución)', ref:'Art. 5.1.2.º',
   e:'Estar disfrutando -con carácter previo a la resolución de concesión- de la cuota reducida de 80 €/mes del art. 38 ter.1 LETA (tarifa plana general). No basta con la bonificación del art. 38 bis ni con regímenes especiales: la norma exige expresamente la cuota reducida del 38 ter.1. Acreditación: justificante TGSS donde figure la base reducida aplicada o resguardo del alta indicando la modalidad de cotización.'},
  {k:'r_andalucia',  t:'Actividad económica/profesional desarrollada en Andalucía', ref:'Art. 5.1.3.º',
   e:'La actividad debe radicarse efectivamente en Andalucía: domicilio fiscal y centro de trabajo en territorio andaluz. Acreditación: modelo 036/037 con domicilio en Andalucía, contrato de arrendamiento, licencia de apertura, o demás documentación que evidencie el ejercicio territorial efectivo de la actividad.'},
  {k:'r_plan_viab',  t:'Plan de viabilidad con cuenta de resultados previsional > 0 en todas las anualidades', ref:'Art. 5.1.4.º',
   e:'Documento de carácter ECONÓMICO-FINANCIERO en el que la solicitante justifica la sostenibilidad del proyecto. Debe incluir cuenta de resultados previsional con resultado POSITIVO (> 0 €) en cada una de las anualidades evaluadas. Suele acompañarse de hipótesis de ingresos, costes fijos y variables, inversiones previstas y financiación. Es un requisito específico de Línea 2 que NO aplica a Línea 1.'},
  {k:'r_no_prohib',  t:'No incurrir en prohibiciones (art. 13.2 LGS y art. 116.2/4/5 TRLGHPJA)', ref:'Art. 5.3',
   e:'Igual que en Línea 1: la beneficiaria no debe incurrir en las prohibiciones del art. 13.2 LGS ni del art. 116.2/4/5 TRLGHPJA (delitos fiscales, concurso, deudas con AEAT/SS/Hacienda autonómica, sanciones firmes, etc.). Se cumplimenta mediante declaración responsable y se comprueba de oficio antes de la propuesta de resolución.'}
];

const CB_OBLIGACIONES = [
  {k:'o_objetivo',   t:'Cumplir el objetivo, ejecutar la actividad y adoptar el comportamiento que fundamenta la concesión', ref:'Art. 20.1.a)',
   e:'Obligación material principal: la beneficiaria debe MANTENER y EJECUTAR efectivamente la actividad económica por cuenta propia que motivó la subvención (alta en RETA, ejercicio real de la actividad declarada en el modelo 036 y comportamiento empresarial coherente). El incumplimiento abre la puerta al reintegro total o parcial conforme al art. 26.'},
  {k:'o_justificar', t:'Justificar requisitos, condiciones, realización de la actividad y finalidad', ref:'Art. 20.1.b)',
   e:'Aportar al órgano concedente la documentación que acredite el cumplimiento de los requisitos exigidos, las condiciones impuestas en la resolución, la realización efectiva de la actividad subvencionada y el cumplimiento de la finalidad. Tratándose de subvenciones a tanto alzado vinculadas al alta en RETA, la justificación se centra en la pervivencia del alta y, en Línea 2, en el plan de viabilidad y mantenimiento del art. 21.'},
  {k:'o_control',    t:'Someterse a control del órgano concedente, IGJA, Tribunal de Cuentas, Cámara de Cuentas y órganos UE', ref:'Art. 20.1.c)',
   e:'La beneficiaria debe permitir las actuaciones de comprobación por parte del órgano concedente y aceptar el control financiero de la Intervención General de la Junta de Andalucía (IGJA), del Tribunal de Cuentas, de la Cámara de Cuentas de Andalucía y, al cofinanciarse con FSE+, de los órganos de control de la Unión Europea (Comisión, OLAF, Tribunal de Cuentas Europeo).'},
  {k:'o_otras_subv', t:'Comunicar la obtención de otras subvenciones, ayudas o ingresos que financien la actividad', ref:'Art. 20.1.d)',
   e:'Comunicación INMEDIATA al órgano concedente de cualquier otra subvención, ayuda, ingreso o recurso obtenido para financiar la misma actividad, ya sea de Administraciones Públicas, entes públicos o privados, nacionales o internacionales. Es esencial para evitar sobrefinanciación y para el cómputo del límite minimis (Reglamento UE 1407/2013).'},
  {k:'o_corriente',  t:'Estar al corriente de obligaciones tributarias, SS y Hacienda autonómica antes de la propuesta de resolución', ref:'Art. 20.1.e)',
   e:'La condición de estar al corriente debe acreditarse en TRES frentes: (1) AEAT - obligaciones tributarias estatales; (2) TGSS - obligaciones con la Seguridad Social; (3) Junta de Andalucía - Hacienda autonómica. Debe cumplirse antes de dictarse la propuesta de resolución y mantenerse hasta el pago. Se verifica de oficio mediante consulta interadministrativa salvo oposición expresa.'},
  {k:'o_conservar',  t:'Conservar documentos justificativos (incluidos electrónicos)', ref:'Art. 20.1.f)',
   e:'Plazo de conservación: al cofinanciarse por FSE+, la conservación se rige por el art. 82 del Reglamento (UE) 2021/1060 - 5 AÑOS desde el 31 de diciembre del año en que se efectúe el último pago. Incluye documentos electrónicos (facturas, justificantes, contratos, alta RETA, modelo 036, vida laboral, etc.). Recomendable archivo digital ordenado por expediente.'},
  {k:'o_15dias',     t:'Suministrar información en plazo de 15 días para fines de transparencia', ref:'Art. 20.1.g)',
   e:'Cuando la Administración requiera información o documentación a efectos de la Ley 1/2014, de Transparencia Pública de Andalucía (y normativa estatal Ley 19/2013), la beneficiaria dispone de un plazo de 15 días hábiles para remitirla. El incumplimiento puede llegar a generar reintegro y posibles sanciones.'},
  {k:'o_publicidad', t:'Hacer constar en publicidad la financiación por la Junta de Andalucía (lenguaje no sexista)', ref:'Art. 20.1.h)',
   e:'En toda la publicidad, comunicación o difusión de la actividad subvencionada (web, RRSS, folletos, rotulación, etc.) debe constar expresamente que está financiada por la Junta de Andalucía, utilizando el logotipo institucional vigente. La redacción debe emplear LENGUAJE NO SEXISTA conforme a la normativa autonómica de igualdad.'},
  {k:'o_fseplus',    t:'Cumplir obligaciones FSE+ (emblema UE, web/RRSS, materiales de comunicación)', ref:'Art. 20.1.i)',
   e:'Al cofinanciarse con el Fondo Social Europeo Plus (Reglamento UE 2021/1057), la beneficiaria debe: (1) hacer figurar el emblema de la UE con la mención "Cofinanciado por la Unión Europea"; (2) incluir referencia explícita en su sitio web y RRSS profesionales; (3) usar las plantillas y materiales de comunicación previstos por el Reglamento (UE) 2021/1060 (anexo IX). Imprescindible para evitar correcciones financieras.'},
  {k:'o_reintegro',  t:'Proceder al reintegro en los supuestos del art. 26', ref:'Art. 20.1.j)',
   e:'Obligación de reintegrar el importe percibido (más intereses de demora) cuando concurra alguna causa del art. 26: reintegro TOTAL si el mantenimiento del alta es ≤ 75 % del periodo o si la pluriactividad excede del 25 %; reintegro PARCIAL si el mantenimiento es > 75 % pero < 100 %, en proporción al periodo no cumplido. Procedimiento conforme a la LGS y al TRLGHPJA.'},
  {k:'o_domicilio',  t:'Comunicar cambios de domicilio o correo electrónico durante el periodo de control', ref:'Art. 20.1.k)',
   e:'Durante el periodo de control (al menos los 12 meses del art. 21 en Línea 2 y los 5 años de conservación documental) la beneficiaria debe comunicar al órgano concedente cualquier modificación de domicilio fiscal, domicilio de la actividad o dirección de correo electrónico. Esto garantiza la efectividad de las notificaciones administrativas posteriores.'},
  {k:'o_visitas',    t:'Facilitar documentación y visitas sobre el terreno de los órganos de control', ref:'Art. 20.1.l)',
   e:'La beneficiaria debe facilitar a los órganos de control (concedente, IGJA, Tribunal y Cámara de Cuentas, órganos UE) tanto la documentación como el acceso físico al lugar donde se desarrolla la actividad ("visitas sobre el terreno") al objeto de verificar la realidad y mantenimiento de la actividad. Negarse o entorpecer esta verificación constituye causa de reintegro.'},
  {k:'o_devvol',     t:'Informar al órgano concedente en caso de devolución voluntaria (art. 27.2)', ref:'Art. 20.1.m)',
   e:'Si la beneficiaria advierte por sí misma una causa de reintegro y opta por la devolución voluntaria del importe (con sus intereses de demora) antes del requerimiento administrativo, debe comunicarlo formalmente al órgano concedente. La devolución voluntaria evita el procedimiento sancionador pero NO exime de los intereses de demora devengados desde el pago.'}
];

const CB_ESPECIFICAS_L2 = [
  {k:'e_mantener12', t:'Mantener ininterrumpidamente la condición de autónoma durante 12 meses desde el día siguiente a la solicitud', ref:'Art. 21.1',
   e:'Obligación NUCLEAR de la Línea 2: la beneficiaria debe permanecer dada de alta en RETA (o grupo 1.º REM) de forma INTERRUMPIDA durante 12 meses computados desde el día siguiente a la fecha de presentación de la solicitud. Cualquier baja antes de los 12 meses determina reintegro: TOTAL si el mantenimiento es ≤ 75 % (≈ 9 meses); PARCIAL y proporcional si es > 75 % pero < 100 %. Se acredita con vida laboral al cierre del periodo.'},
  {k:'e_compat25',   t:'No compatibilizar la actividad por cuenta propia con cuenta ajena más del 25 % del periodo (≈ 91 días)', ref:'Art. 21.1',
   e:'Durante esos 12 meses, la beneficiaria NO puede simultanear el alta en RETA con un alta por cuenta ajena (régimen general u otros) por un periodo superior al 25 % del periodo controlado, equivalente a unos 91 días naturales. Superar este umbral determina REINTEGRO TOTAL conforme al art. 26. La pluriactividad puntual por debajo del 25 % es admisible. Se controla con la vida laboral.'}
];

const CB_DOCS = [
  {k:'d_solicitud',  t:'Solicitud presentada y justificante de registro electrónico'},
  {k:'d_resolucion', t:'Resolución de concesión'},
  {k:'d_planviab',   t:'Plan de viabilidad (sólo Línea 2) con cuenta de resultados previsional'},
  {k:'d_alta_reta',  t:'Resolución de alta en RETA (o grupo 1.º REM)'},
  {k:'d_modelo036',  t:'Modelo 036/037 de alta en censo AEAT'},
  {k:'d_vidalab',    t:'Informe de vida laboral actualizado'},
  {k:'d_corriente',  t:'Certificados de estar al corriente con AEAT, SS y Hacienda autonómica'},
  {k:'d_minimis',    t:'Declaración responsable de ayudas de minimis percibidas (3 ejercicios)'},
  {k:'d_publicidad', t:'Pruebas de publicidad (web, RRSS, materiales) con emblema UE / logos'}
];
