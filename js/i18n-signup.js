/* Sign-up words only. Volunteers can fix a word here.
   Spanish text needs review by a fluent volunteer before launch.
   Option values stay English. Only the words people see change. */

(function () {
  var YESNO = { Yes: "Sí", No: "No", "Prefer not to say": "Prefiero no decir" };

  window.SIGNUP_I18N = {
    en: {
      pageTitle: "Sign up",
      docTitle: "Sign up | First Baptist Food Pantry",
      langLabel: "Language",
      intro: "Welcome. This form starts your sign-up. If you are here now, wait for your number. When it's called, come to the office. We'll finish your sign-up there and give you your ticket. If you signed up from home, come during open hours. In the office, we'll finish your sign-up and give you your ticket.",
      privacyIntro: "Only pantry leaders see what you type. We keep it private in the pantry's Google account. We do not share it or sell it. We use it only to serve your household.",
      privacyShort: "Only pantry leaders see what you type. We keep it private in the pantry's Google account. We do not share it or sell it. We use it only to serve your household.",
      privacyTitle: "Your answers",
      privacy1: "Only pantry leaders see what you type.",
      privacy2: "We keep it private in the pantry's Google account.",
      privacy3: "We do not share it or sell it. We use it only to serve your household.",
      privacy4: "You can skip any question that is not marked required.",
      required: "(required)",
      optional: "(optional)",
      selectPlaceholder: "Select if you want",
      stepLine: "Step {n} of 6: {title}",
      steps: ["About you", "Where you live", "Your household", "Income and help", "Food needs", "More about you"],
      person: "Person {n}",
      next: "Next",
      back: "Back",
      submit: "Sign up",
      skip: "Skip this step",
      sending: "Sending…",
      addPerson: "Add another person",
      remove: "Remove",
      otherPeople: "Other people in your home",
      memberEthnicity: "Which of these describe this person? Pick all that apply.",
      incomeHeading: "Income",
      benefitsHeading: "Benefits and help",
      optionalBanner: "These questions are optional. You can skip them.",
      statementIntro: "A volunteer will read this with you at your visit. You can tick the box now or wait.",
      statement: "I certify that my monthly gross household income is at or below the guideline listed, based on the number in my household. I also certify that, as of today, my household resides in Kentucky. This form is being completed in connection with the receipt of Federal assistance. I understand that making false certification may result in having to pay the State for the value of the food improperly issued to me and may subject me to criminal prosecution under State and Federal law.",
      certify: "I read the statement above.",
      summary: "Please check the highlighted questions.",
      dobHint: "Example: 05/10/1985",
      sizeHint: "Count yourself and everyone who lives with you. You do not have to list everyone below, but it helps.",
      incomeHint: "Add up what everyone in your home gets each month before taxes. Count work, Social Security, disability, unemployment, child support. A guess is fine. You do not need pay stubs or any papers.",
      labels: {
        first_name: "First name",
        middle_name: "Middle name",
        last_name: "Last name",
        maiden_name: "Another last name you have used (like before you married)",
        nickname: "Name you like to be called",
        dob: "Birth date (MM/DD/YYYY)",
        language: "Language you speak best",
        phone: "Best phone number",
        phone_type: "Is this a cell phone or a home phone?",
        email: "Email",
        county: "What county do you live in?",
        snap: "Does your household get SNAP (food stamps)?",
        street: "Street address",
        apt: "Apartment or unit",
        city: "City",
        state: "State",
        zip: "ZIP code",
        mailing_address: "Mailing address (only if it is different)",
        household_size: "How many people live in your home? Count yourself.",
        household_disability: "Does anyone in your home have a disability?",
        household_military: "Has anyone in your home served in the military?",
        income_monthly: "About how much money does your whole household get each month, before taxes?",
        benefits: "Does anyone in your home get any of these?",
        other_concerns: "Is any of this true for anyone in your home right now?",
        dietary: "Does anyone in your home have a food allergy or special diet?",
        cooks_holiday_meals: "Do you cook holiday meals at home?",
        gender: "Gender",
        ethnicity: "Which of these describe you? Pick all that apply.",
        marital_status: "Marital status",
        education: "How far did you go in school?",
        employment: "Work",
        housing_type: "Where do you live?",
        notes: "Anything else you want us to know? If you picked Other above, tell us here.",
        first: "First name",
        last: "Last name",
        relationship: "How are they related to you?"
      },
      errors: {
        first_name: "Please enter your first name.",
        last_name: "Please enter your last name.",
        street: "Please enter your street address.",
        city: "Please enter your city.",
        state: "Please choose your state.",
        zip: "Please enter a 5-digit ZIP code.",
        household_size: "Please enter a whole number from 1 to 30.",
        dob: "Please enter a real birth date in the past.",
        dobMonth: "Please check the month. It should be 01 to 12.",
        dobDay: "That day isn't in that month.",
        dobYear: "Please check the year.",
        dobFuture: "That date hasn't happened yet.",
        dobIncomplete: "Please enter the whole date as MM/DD/YYYY.",
        phone: "Please enter a 10-digit phone number.",
        income: "Please enter a number from 0 to 100000.",
        check: "Please check this answer.",
        limit: "Please use {n} characters or fewer.",
        memberFirst: "Please enter this person's first name.",
        memberEthnicity: "Please pick at least one for this person. Prefer not to answer is okay.",
        county: "Please choose your county.",
        ethnicity: "Please pick at least one. Prefer not to answer is okay.",
        email: "Please check the email address.",
        save: "We could not save your sign-up. Please try again. If it still does not work, call us and we will help you."
      },
      addressCheck: {
        found: "We found this address:",
        use: "Use this address",
        keep: "Keep what I typed",
        missing: "We couldn't find that address. That's OK, you can keep going. A volunteer will check it with you.",
        continue: "Continue",
        unit: "Do you have an apartment or unit number? Add it above."
      },
      confirm: {
        title: "You're signed up",
        thanks: "Thank you.",
        hereLead: "At the pantry now?",
        hereBody: "Wait for your number. When it's called, come to the office. We'll finish your sign-up there and give you your ticket.",
        homeLead: "Signed up from home?",
        homeBody: "Come during open hours. In the office, we'll finish your sign-up and give you your ticket.",
        hours: "Hours: ",
        where: "Where: ",
        maps: "Open this address in maps",
        call: "Call ",
        back: "Back to home"
      },
      options: {}
    },
    es: {
      pageTitle: "Inscribirse",
      docTitle: "Inscribirse | First Baptist Food Pantry",
      langLabel: "Idioma",
      intro: "Bienvenido. Este formulario empieza su inscripción. Si está aquí ahora, espere su número. Cuando lo llamen, venga a la oficina. Allí terminamos su inscripción y le damos su boleto. Si se inscribió desde su casa, venga en el horario de atención. En la oficina terminamos su inscripción y le damos su boleto.",
      privacyIntro: "Solo los líderes de la despensa ven lo que usted escribe. Lo guardamos en privado en la cuenta de Google de la despensa. No lo compartimos ni lo vendemos. Lo usamos solo para servir a su hogar.",
      privacyShort: "Solo los líderes de la despensa ven lo que usted escribe. Lo guardamos en privado en la cuenta de Google de la despensa. No lo compartimos ni lo vendemos. Lo usamos solo para servir a su hogar.",
      privacyTitle: "Sus respuestas",
      privacy1: "Solo los líderes de la despensa ven lo que usted escribe.",
      privacy2: "Lo guardamos en privado en la cuenta de Google de la despensa.",
      privacy3: "No lo compartimos ni lo vendemos. Lo usamos solo para servir a su hogar.",
      privacy4: "Puede saltar cualquier pregunta que no diga obligatoria.",
      required: "(obligatorio)",
      optional: "(opcional)",
      selectPlaceholder: "Elija si quiere",
      stepLine: "Paso {n} de 6: {title}",
      steps: ["Sobre usted", "Dónde vive", "Su hogar", "Ingresos y ayuda", "Necesidades de comida", "Más sobre usted"],
      person: "Persona {n}",
      next: "Siguiente",
      back: "Atrás",
      submit: "Inscribirse",
      skip: "Saltar este paso",
      sending: "Enviando…",
      addPerson: "Agregar a otra persona",
      remove: "Quitar",
      otherPeople: "Otras personas en su casa",
      memberEthnicity: "¿Cuáles de estos describen a esta persona? Puede marcar todos los que apliquen.",
      incomeHeading: "Ingresos",
      benefitsHeading: "Beneficios y ayuda",
      optionalBanner: "Estas preguntas son opcionales. Puede saltarlas.",
      statementIntro: "Un voluntario leerá esto con usted en su visita. Puede marcar la casilla ahora o esperar.",
      statement: "Certifico que el ingreso mensual bruto de mi hogar está en o por debajo de la guía, según el número de personas en mi hogar. También certifico que, hoy, mi hogar vive en Kentucky. Este formulario se llena para recibir ayuda federal. Entiendo que una certificación falsa puede hacer que tenga que pagarle al estado el valor de la comida que recibí indebidamente y puede llevar a un proceso penal bajo la ley estatal y federal.",
      certify: "Leí la declaración de arriba.",
      summary: "Revise las preguntas marcadas.",
      dobHint: "MM/DD/AAAA",
      sizeHint: "Cuéntese usted y a todas las personas que viven con usted. No tiene que anotar a todos abajo, pero ayuda.",
      incomeHint: "Sume lo que recibe cada persona de su casa cada mes, antes de impuestos. Cuente el trabajo, el Seguro Social, la discapacidad, el desempleo y la manutención de los hijos. Un cálculo aproximado está bien. No necesita talones de pago ni papeles.",
      labels: {
        first_name: "Nombre",
        middle_name: "Segundo nombre",
        last_name: "Apellido",
        maiden_name: "Otro apellido que haya usado (por ejemplo, antes de casarse)",
        nickname: "Nombre con el que le gusta que le hablen",
        dob: "Fecha de nacimiento (MM/DD/AAAA)",
        language: "Idioma que mejor habla",
        phone: "Mejor número de teléfono",
        phone_type: "¿Es un celular o un teléfono de casa?",
        email: "Correo electrónico",
        county: "¿En qué condado vive?",
        snap: "¿Su hogar recibe SNAP (cupones de comida)?",
        street: "Dirección",
        apt: "Apartamento o unidad",
        city: "Ciudad",
        state: "Estado",
        zip: "Código postal",
        mailing_address: "Dirección de correo (solo si es diferente)",
        household_size: "¿Cuántas personas viven en su casa? Inclúyase.",
        household_disability: "¿Alguien en su casa tiene una discapacidad?",
        household_military: "¿Alguien en su casa ha servido en las fuerzas armadas?",
        income_monthly: "¿Cuánto dinero recibe todo su hogar cada mes, antes de impuestos?",
        benefits: "¿Alguien en su casa recibe alguno de estos?",
        other_concerns: "¿Alguna de estas cosas es cierta para alguien en su casa ahora?",
        dietary: "¿Alguien en su casa tiene una alergia a un alimento o una dieta especial?",
        cooks_holiday_meals: "¿Usted cocina comidas de días festivos en casa?",
        gender: "Género",
        ethnicity: "¿Cuáles de estos lo describen? Puede marcar todos los que apliquen.",
        marital_status: "Estado civil",
        education: "¿Hasta dónde llegó en la escuela?",
        employment: "Trabajo",
        housing_type: "¿Dónde vive?",
        notes: "¿Algo más que quiera que sepamos? Si marcó Otro arriba, díganoslo aquí.",
        first: "Nombre",
        last: "Apellido",
        relationship: "¿Cómo está relacionado con usted?"
      },
      errors: {
        first_name: "Escriba su nombre.",
        last_name: "Escriba su apellido.",
        street: "Escriba su dirección.",
        city: "Escriba su ciudad.",
        state: "Elija su estado.",
        zip: "Escriba un código postal de 5 números.",
        household_size: "Escriba un número entero del 1 al 30.",
        dob: "Escriba una fecha de nacimiento real que ya pasó.",
        dobMonth: "Revise el mes. Debe ser del 01 al 12.",
        dobDay: "Ese día no está en ese mes.",
        dobYear: "Revise el año.",
        dobFuture: "Esa fecha todavía no llega.",
        dobIncomplete: "Escriba la fecha completa: MM/DD/AAAA.",
        phone: "Escriba un número de teléfono de 10 dígitos.",
        income: "Escriba un número del 0 al 100000.",
        check: "Revise esta respuesta.",
        limit: "Use {n} caracteres o menos.",
        memberFirst: "Escriba el nombre de esta persona.",
        memberEthnicity: "Elija al menos uno para esta persona. Puede elegir Prefiero no responder.",
        county: "Elija su condado.",
        ethnicity: "Elija al menos uno. Puede elegir Prefiero no responder.",
        email: "Revise el correo electrónico.",
        save: "No pudimos guardar su inscripción. Inténtelo de nuevo. Si sigue sin funcionar, llámenos y le ayudamos."
      },
      addressCheck: {
        found: "Encontramos esta dirección:",
        use: "Usar esta dirección",
        keep: "Dejar lo que escribí",
        missing: "No encontramos esa dirección. Está bien, puede seguir. Un voluntario la revisará con usted.",
        continue: "Continuar",
        unit: "¿Tiene un número de apartamento o unidad? Agréguelo arriba."
      },
      confirm: {
        title: "Ya está inscrito",
        thanks: "Gracias.",
        hereLead: "¿Está en la despensa ahora?",
        hereBody: "Espere su número. Cuando lo llamen, venga a la oficina. Allí terminamos su inscripción y le damos su boleto.",
        homeLead: "¿Se inscribió desde su casa?",
        homeBody: "Venga en el horario de atención. En la oficina terminamos su inscripción y le damos su boleto.",
        hours: "Horario: ",
        where: "Dónde: ",
        maps: "Abrir esta dirección en el mapa",
        call: "Llamar al ",
        back: "Volver al inicio"
      },
      options: {}
    }
  };

  var shared = {
    language: {
      English: { en: "English", es: "Inglés" },
      Spanish: { en: "Spanish", es: "Español" },
      Chinese: { en: "Chinese", es: "Chino" },
      Japanese: { en: "Japanese", es: "Japonés" },
      French: { en: "French", es: "Francés" },
      Vietnamese: { en: "Vietnamese", es: "Vietnamita" },
      German: { en: "German", es: "Alemán" },
      Arabic: { en: "Arabic", es: "Árabe" },
      Swahili: { en: "Swahili", es: "Suajili" },
      Ukrainian: { en: "Ukrainian", es: "Ucraniano" },
      Cantonese: { en: "Cantonese", es: "Cantonés" },
      Other: { en: "Other", es: "Otro" }
    },
    state: {
      AL: { en: "Alabama", es: "Alabama" },
      AK: { en: "Alaska", es: "Alaska" },
      AZ: { en: "Arizona", es: "Arizona" },
      AR: { en: "Arkansas", es: "Arkansas" },
      CA: { en: "California", es: "California" },
      CO: { en: "Colorado", es: "Colorado" },
      CT: { en: "Connecticut", es: "Connecticut" },
      DE: { en: "Delaware", es: "Delaware" },
      DC: { en: "District of Columbia", es: "Distrito de Columbia" },
      FL: { en: "Florida", es: "Florida" },
      GA: { en: "Georgia", es: "Georgia" },
      HI: { en: "Hawaii", es: "Hawái" },
      ID: { en: "Idaho", es: "Idaho" },
      IL: { en: "Illinois", es: "Illinois" },
      IN: { en: "Indiana", es: "Indiana" },
      IA: { en: "Iowa", es: "Iowa" },
      KS: { en: "Kansas", es: "Kansas" },
      KY: { en: "Kentucky", es: "Kentucky" },
      LA: { en: "Louisiana", es: "Luisiana" },
      ME: { en: "Maine", es: "Maine" },
      MD: { en: "Maryland", es: "Maryland" },
      MA: { en: "Massachusetts", es: "Massachusetts" },
      MI: { en: "Michigan", es: "Míchigan" },
      MN: { en: "Minnesota", es: "Minnesota" },
      MS: { en: "Mississippi", es: "Misisipi" },
      MO: { en: "Missouri", es: "Misuri" },
      MT: { en: "Montana", es: "Montana" },
      NE: { en: "Nebraska", es: "Nebraska" },
      NV: { en: "Nevada", es: "Nevada" },
      NH: { en: "New Hampshire", es: "Nuevo Hampshire" },
      NJ: { en: "New Jersey", es: "Nueva Jersey" },
      NM: { en: "New Mexico", es: "Nuevo México" },
      NY: { en: "New York", es: "Nueva York" },
      NC: { en: "North Carolina", es: "Carolina del Norte" },
      ND: { en: "North Dakota", es: "Dakota del Norte" },
      OH: { en: "Ohio", es: "Ohio" },
      OK: { en: "Oklahoma", es: "Oklahoma" },
      OR: { en: "Oregon", es: "Oregón" },
      PA: { en: "Pennsylvania", es: "Pensilvania" },
      RI: { en: "Rhode Island", es: "Rhode Island" },
      SC: { en: "South Carolina", es: "Carolina del Sur" },
      SD: { en: "South Dakota", es: "Dakota del Sur" },
      TN: { en: "Tennessee", es: "Tennessee" },
      TX: { en: "Texas", es: "Texas" },
      UT: { en: "Utah", es: "Utah" },
      VT: { en: "Vermont", es: "Vermont" },
      VA: { en: "Virginia", es: "Virginia" },
      WA: { en: "Washington", es: "Washington" },
      WV: { en: "West Virginia", es: "Virginia Occidental" },
      WI: { en: "Wisconsin", es: "Wisconsin" },
      WY: { en: "Wyoming", es: "Wyoming" }
    }
  };

  function copyOptions(group, pairs) {
    window.SIGNUP_I18N.en.options[group] = {};
    window.SIGNUP_I18N.es.options[group] = {};
    Object.keys(pairs).forEach(function (value) {
      window.SIGNUP_I18N.en.options[group][value] = pairs[value].en;
      window.SIGNUP_I18N.es.options[group][value] = pairs[value].es;
    });
  }

  copyOptions("language", shared.language);
  copyOptions("state", shared.state);
  copyOptions("household_disability", {
    Yes: { en: "Yes", es: "Sí" },
    No: { en: "No", es: "No" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("household_military", {
    "No one": { en: "No one", es: "Nadie" },
    Veteran: { en: "Veteran", es: "Veterano" },
    "Active duty": { en: "Active duty", es: "Servicio activo" },
    "National Guard or Reserve": { en: "National Guard or Reserve", es: "Guardia Nacional o Reserva" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("benefits", {
    Medicaid: { en: "Medicaid", es: "Medicaid" },
    Medicare: { en: "Medicare", es: "Medicare" },
    "Social Security": { en: "Social Security", es: "Seguro Social" },
    Veterans: { en: "Veterans benefits", es: "Beneficios de veteranos" },
    WIC: { en: "WIC", es: "WIC" },
    SSDI: { en: "SSDI (disability)", es: "SSDI (discapacidad)" },
    TANF: { en: "TANF (cash help for families)", es: "TANF (ayuda en efectivo para familias)" },
    "Food stamps": { en: "Food stamps (SNAP)", es: "Cupones de comida (SNAP)" },
    Wellcare: { en: "Wellcare", es: "Wellcare" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] },
    Other: { en: "Other", es: "Otro" }
  });
  copyOptions("other_concerns", {
    "At risk of homeless": { en: "At risk of losing our home", es: "En riesgo de perder nuestro hogar" },
    Unhoused: { en: "No steady place to live", es: "Sin un lugar estable para vivir" },
    Pregnant: { en: "Pregnant", es: "Embarazada" },
    Evacuee: { en: "Had to leave home because of a disaster", es: "Tuvo que irse de casa por un desastre" },
    Other: { en: "Other", es: "Otro" }
  });
  copyOptions("dietary", {
    "Low sugar": { en: "Low sugar", es: "Poca azúcar" },
    "Low sodium": { en: "Low sodium", es: "Poca sal" },
    "Gluten-free": { en: "Gluten-free", es: "Sin gluten" },
    "Dairy allergy": { en: "Dairy allergy", es: "Alergia a los lácteos" },
    "Peanut allergy": { en: "Peanut allergy", es: "Alergia al maní" },
    "Tree nut allergy": { en: "Tree nut allergy", es: "Alergia a las nueces" },
    "Seafood allergy": { en: "Seafood allergy", es: "Alergia a los mariscos" },
    Vegetarian: { en: "Vegetarian", es: "Vegetariano" },
    Vegan: { en: "Vegan", es: "Vegano" },
    Kosher: { en: "Kosher", es: "Kosher" },
    "Soft diet": { en: "Soft diet", es: "Comida blanda" },
    Halal: { en: "Halal", es: "Halal" },
    "Infant formula": { en: "Infant formula", es: "Fórmula para bebés" },
    "Infant food": { en: "Infant food", es: "Comida para bebés" },
    "Nutrition supplements": { en: "Nutrition supplements", es: "Suplementos de nutrición" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] },
    Other: { en: "Other", es: "Otro" }
  });
  copyOptions("cooks_holiday_meals", {
    Yes: { en: "Yes", es: "Sí" },
    No: { en: "No", es: "No" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("gender", {
    Female: { en: "Female", es: "Femenino" },
    Male: { en: "Male", es: "Masculino" },
    "Non-binary": { en: "Non-binary", es: "No binario" },
    Other: { en: "Other", es: "Otro" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("ethnicity", {
    "African American/Black": { en: "African American/Black", es: "Afroamericano o negro" },
    Asian: { en: "Asian", es: "Asiático" },
    "Caucasian/White": { en: "Caucasian/White", es: "Blanco" },
    "Hispanic/Latino": { en: "Hispanic/Latino", es: "Hispano o latino" },
    "Middle Eastern": { en: "Middle Eastern", es: "Del Medio Oriente" },
    "Native American": { en: "Native American", es: "Nativo americano" },
    "Pacific Islander": { en: "Pacific Islander", es: "De las islas del Pacífico" },
    "North African": { en: "North African", es: "Del norte de África" },
    "Native Alaskan": { en: "Native Alaskan", es: "Nativo de Alaska" },
    "Native Hawaiian": { en: "Native Hawaiian", es: "Nativo de Hawái" },
    "Other Multi-racial": { en: "Other Multi-racial", es: "Multirracial" },
    "Prefer not to answer": { en: "Prefer not to answer", es: "Prefiero no responder" }
  });
  copyOptions("phone_type", {
    Cell: { en: "Cell", es: "Celular" },
    Home: { en: "Home", es: "Casa" }
  });
  copyOptions("snap", {
    Yes: { en: "Yes", es: "Sí" },
    No: { en: "No", es: "No" },
    "Need SNAP Application Assistance": { en: "I need help applying for SNAP", es: "Necesito ayuda para solicitar SNAP" },
    "Prefer not to answer": { en: "Prefer not to answer", es: "Prefiero no responder" }
  });
  copyOptions("county", {
    "x Other State(s)": { en: "I live outside Kentucky", es: "Vivo fuera de Kentucky" }
  });
  copyOptions("marital_status", {
    Single: { en: "Single", es: "Soltero" },
    Married: { en: "Married", es: "Casado" },
    "Living together": { en: "Living together", es: "Vive en pareja" },
    "Common law": { en: "Common law", es: "Unión de hecho" },
    Separated: { en: "Separated", es: "Separado" },
    Divorced: { en: "Divorced", es: "Divorciado" },
    Widowed: { en: "Widowed", es: "Viudo" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("education", {
    "Grade 0-8": { en: "Grades 0 to 8", es: "Grados 0 a 8" },
    "HS incomplete": { en: "Some high school", es: "Algo de secundaria" },
    "HS/GED": { en: "High school diploma or GED", es: "Diploma de secundaria o GED" },
    "Trade/Tech": { en: "Trade or technical school", es: "Escuela técnica" },
    "College incomplete": { en: "Some college", es: "Algo de universidad" },
    "2-yr": { en: "2-year degree", es: "Título de 2 años" },
    "4-yr": { en: "4-year degree", es: "Título de 4 años" },
    "Master's": { en: "Master's degree", es: "Maestría" },
    PhD: { en: "PhD or doctorate", es: "Doctorado" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("employment", {
    "Employed full-time": { en: "Employed full-time", es: "Trabajo de tiempo completo" },
    "Employed part-time": { en: "Employed part-time", es: "Trabajo de medio tiempo" },
    "Self-employed": { en: "Self-employed", es: "Trabajo por mi cuenta" },
    Unemployed: { en: "Unemployed", es: "Sin trabajo" },
    Retired: { en: "Retired", es: "Jubilado" },
    "Unable to work": { en: "Unable to work", es: "No puede trabajar" },
    Student: { en: "Student", es: "Estudiante" },
    Homemaker: { en: "Homemaker", es: "Cuida el hogar" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("housing_type", {
    Own: { en: "Own", es: "Casa propia" },
    Rent: { en: "Rent", es: "Renta" },
    "Staying with family or friends": { en: "Staying with family or friends", es: "Vive con familia o amigos" },
    "Shelter or transitional housing": { en: "Shelter or transitional housing", es: "Albergue o vivienda temporal" },
    "Motel or hotel": { en: "Motel or hotel", es: "Motel u hotel" },
    Other: { en: "Other", es: "Otro" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });
  copyOptions("relationship", {
    "Spouse or partner": { en: "Spouse or partner", es: "Esposo, esposa o pareja" },
    Child: { en: "Child", es: "Hijo o hija" },
    Grandchild: { en: "Grandchild", es: "Nieto o nieta" },
    Parent: { en: "Parent", es: "Padre o madre" },
    Sibling: { en: "Sibling", es: "Hermano o hermana" },
    "Other relative": { en: "Other relative", es: "Otro familiar" },
    "Not related": { en: "Not related", es: "No es familiar" },
    "Prefer not to say": { en: "Prefer not to say", es: YESNO["Prefer not to say"] }
  });

  window.signupStrings = function (lang) {
    return window.SIGNUP_I18N[lang] || window.SIGNUP_I18N.en;
  };
})();
