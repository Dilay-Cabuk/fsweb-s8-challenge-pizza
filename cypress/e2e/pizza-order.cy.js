describe("Pizza Sipariş Uygulaması", () => {

  function fillValidForm() {
    cy.get("#name").type("Test Kullanıcı");
    cy.get("#size-medium").check();
    cy.get("#dough").select("Normal");

    cy.get("#ingredient-pepperoni").check();
    cy.get("#ingredient-domates").check();
    cy.get("#ingredient-biber").check();
    cy.get("#ingredient-sucuk").check();
  }

  function mockSuccessfulOrder() {
    cy.intercept("POST", "https://reqres.in/api/pizza", (req) => {
      req.reply({
        statusCode: 201,
        body: {
          ...req.body,
          id: "123",
          createdAt: new Date().toISOString(),
        },
      });
    }).as("createOrder");
  }

  beforeEach(() => {
    cy.visit("/order");
  });

  // TEST 1 - İsim input kontrolü

  it("İsim inputuna veri girilebilmeli", () => {
    cy.get("#name")
      .type("Test Kullanıcı")
      .should("have.value", "Test Kullanıcı");
  });

  // TEST 2 - Birden fazla malzeme seçimi

  it("Birden fazla malzeme seçilebilmeli", () => {
    cy.get("#ingredient-pepperoni").check();
    cy.get("#ingredient-domates").check();
    cy.get("#ingredient-biber").check();
    cy.get("#ingredient-sucuk").check();

    cy.get('input[name="ingredients"]:checked')
      .should("have.length", 4);
  });

  // TEST 3 - Form gönderimi

  it("Geçerli sipariş formu gönderilebilmeli", () => {
    mockSuccessfulOrder();
    fillValidForm();

    cy.get(".order-submit")
      .should("be.enabled")
      .click();

    cy.wait("@createOrder").then(({ request, response }) => {
      expect(request.body.name).to.equal("Test Kullanıcı");
      expect(request.body.ingredients).to.have.length(4);
      expect(response.statusCode).to.equal(201);
    });

    cy.url().should("include", "/success");
  });

  // TEST 4 - Form validation

  it("Geçersiz formda sipariş butonu pasif olmalı", () => {
    cy.get(".order-submit").should("be.disabled");

    fillValidForm();

    cy.get(".order-submit").should("be.enabled");

    cy.get("#name").clear().type("Al");
    cy.get(".order-submit").should("be.disabled");

    cy.get("#name").clear().type("Test Kullanıcı");
    cy.get(".order-submit").should("be.enabled");

    cy.get("#ingredient-sucuk").uncheck();
    cy.get(".order-submit").should("be.disabled");
  });

  // TEST 5 - Adet ve fiyat hesaplaması

  it("Pizza adedi ve toplam fiyat doğru hesaplanmalı", () => {
    fillValidForm();

    cy.get(".order-quantity span").should("have.text", "1");

    cy.get('[aria-label="Sipariş adedini azalt"]').click();

    cy.get(".order-quantity span").should("have.text", "1");

    cy.get('[aria-label="Sipariş adedini artır"]').click();

    cy.get(".order-quantity span").should("have.text", "2");

    cy.get(".order-summary").should("contain.text", "40.00");
    cy.get(".order-total").should("contain.text", "211.00");
  });

  // TEST 6 - Success Page

  it("Sipariş bilgileri başarı sayfasında gösterilmeli", () => {
    mockSuccessfulOrder();
    fillValidForm();

    cy.get("#note").type("Pizza sıcak olsun.");

    cy.get(".order-submit").click();

    cy.wait("@createOrder");

    cy.url().should("include", "/success");

    cy.get(".success-page")
      .should("contain.text", "SİPARİŞ ALINDI")
      .and("contain.text", "Test Kullanıcı")
      .and("contain.text", "Orta")
      .and("contain.text", "Normal")
      .and("contain.text", "Pepperoni")
      .and("contain.text", "Pizza sıcak olsun.");

    cy.get(".success-order-summary")
      .should("contain.text", "105.50");
  });

  // TEST 7 - API hata yönetimi

  it("API hatasında kullanıcıya hata mesajı gösterilmeli", () => {
    cy.intercept("POST", "https://reqres.in/api/pizza", {
      statusCode: 500,
      body: {
        error: "Server error",
      },
    }).as("failedOrder");

    fillValidForm();

    cy.get(".order-submit").click();

    cy.wait("@failedOrder");

    cy.get(".order-error").should(
      "contain.text",
      "Sipariş oluşturulamadı. Lütfen tekrar deneyiniz."
    );

    cy.url().should("include", "/order");

    cy.get(".order-submit").should("be.enabled");

    cy.get("#name").should("have.value", "Test Kullanıcı");
  });

});