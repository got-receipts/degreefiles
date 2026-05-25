const assert = require("assert");
const Web3 = require("web3");
const Diplomas = require("../client/src/contracts/Diplomas.json");

const UNIVERSITY =
  "State University of New York - University at Albany";

const expectRevert = async (operation, message) => {
  try {
    await operation();
    assert.fail("Expected transaction to revert");
  } catch (error) {
    assert.ok(
      error.message.includes(message),
      `Expected revert message "${message}", received "${error.message}"`
    );
  }
};

const run = async () => {
  const rpcUrl = process.env.DEVELOPMENT_RPC_URL || "http://127.0.0.1:7545";
  const web3 = new Web3(rpcUrl);
  const accounts = await web3.eth.getAccounts();
  assert.ok(accounts.length >= 2, "The development chain needs two accounts.");

  const owner = accounts[0];
  const outsider = accounts[1];
  const registry = await new web3.eth.Contract(Diplomas.abi)
    .deploy({ data: Diplomas.bytecode })
    .send({ from: owner, gas: 6000000 });

  await registry.methods
    .createCert(
      "ualbany-check-001",
      0,
      "Bachelor of Science",
      UNIVERSITY,
      "Jane A. Doe",
      "Given in the City of Albany.",
      "verification-pdf-hash"
    )
    .send({ from: owner, gas: 500000 });

  assert.strictEqual(
    await registry.methods.certValid("ualbany-check-001", owner).call(),
    true
  );
  assert.strictEqual(
    await registry.methods
      .proofOfExistence(
        "ualbany-check-001",
        owner,
        "verification-pdf-hash"
      )
      .call(),
    true
  );

  await expectRevert(
    () =>
      registry.methods
        .createCert(
          "outsider",
          0,
          "Bachelor of Science",
          UNIVERSITY,
          "Student",
          "Details",
          "hash"
        )
        .call({ from: outsider }),
    "Only the university issuer can perform this action"
  );

  await expectRevert(
    () =>
      registry.methods
        .createCert(
          "other-school",
          0,
          "Bachelor of Science",
          "Another University",
          "Student",
          "Details",
          "hash"
        )
        .call({ from: owner }),
    "Institution is not authorized"
  );

  await registry.methods
    .voidCert("ualbany-check-001")
    .send({ from: owner, gas: 500000 });
  const record = await registry.methods.getCert("ualbany-check-001", owner).call();
  assert.ok(Number(record.voidedOn) > 0, "Voided timestamp must be recorded.");
  assert.strictEqual(
    await registry.methods.certValid("ualbany-check-001", owner).call(),
    false
  );
  assert.strictEqual(
    await registry.methods
      .proofOfExistence(
        "ualbany-check-001",
        owner,
        "verification-pdf-hash"
      )
      .call(),
    false
  );

  console.log("Diploma registry integration checks passed.");
};

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
