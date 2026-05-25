const Diplomas = artifacts.require("./Diplomas.sol");

const UNIVERSITY =
  "State University of New York - University at Albany";

contract("Diplomas", (accounts) => {
  const owner = accounts[0];
  const outsider = accounts[1];

  it("allows the authorized issuer to create and validate a diploma", async () => {
    const registry = await Diplomas.new({ from: owner });

    await registry.createCert(
      "ualbany-001",
      0,
      "Bachelor of Science",
      UNIVERSITY,
      "Jane A. Doe",
      "Given in the City of Albany.",
      "pdf-sha-256",
      { from: owner }
    );

    assert.equal(
      await registry.certValid("ualbany-001", owner),
      true,
      "issued diploma should validate"
    );
    assert.equal(
      await registry.proofOfExistence("ualbany-001", owner, "pdf-sha-256"),
      true,
      "registered PDF proof should validate"
    );
  });

  it("prevents unapproved wallets and institution labels from issuing", async () => {
    const registry = await Diplomas.new({ from: owner });

    try {
      await registry.createCert(
        "unauthorized-wallet",
        0,
        "Bachelor of Science",
        UNIVERSITY,
        "Student",
        "Details",
        "hash",
        { from: outsider }
      );
      assert.fail("outsider should not issue diplomas");
    } catch (error) {
      assert.include(
        error.message,
        "Only the university issuer can perform this action"
      );
    }

    try {
      await registry.createCert(
        "unauthorized-school",
        0,
        "Bachelor of Science",
        "Another University",
        "Student",
        "Details",
        "hash",
        { from: owner }
      );
      assert.fail("other university label should not be accepted");
    } catch (error) {
      assert.include(error.message, "Institution is not authorized");
    }
  });

  it("retains a voided diploma record while rejecting its validity and proof", async () => {
    const registry = await Diplomas.new({ from: owner });

    await registry.createCert(
      "voided-credential",
      0,
      "Master of Arts",
      UNIVERSITY,
      "Graduate",
      "Details",
      "official-document-hash",
      { from: owner }
    );
    await registry.voidCert("voided-credential", { from: owner });

    const record = await registry.getCert("voided-credential", owner);
    assert.isAbove(
      Number(record.voidedOn),
      0,
      "voiding should record an audit timestamp"
    );
    assert.equal(
      await registry.certValid("voided-credential", owner),
      false,
      "voided diploma should not validate"
    );
    assert.equal(
      await registry.proofOfExistence(
        "voided-credential",
        owner,
        "official-document-hash"
      ),
      false,
      "voided diploma PDF should not authenticate"
    );
  });
});
