import assert from 'node:assert/strict';
import { verify } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { cli, dependency } from './lib/dependency-high-dec09-context.mjs';
import { Owner } from './lib/dependency-high-dec09-owner.mjs';

test('A03 AC3 both Expo requesters bind node-forge 1.4.4', () => {
  const expo = cli();
  const certificates = dependency(expo.require, '@expo/code-signing-certificates');
  assert.equal(dependency(expo.require, 'node-forge').version, '1.4.4');
  assert.equal(dependency(certificates.require, 'node-forge').version, '1.4.4');
});

test('A03 AC3 actual Expo key, PEM, certificate, CSR and UTF8 manifest operations', async t => {
  const owner = new Owner(t);
  const directory = owner.scratch();
  const expo = cli();
  const certs = expo.require('@expo/code-signing-certificates');
  const forge = dependency(expo.require, '@expo/code-signing-certificates').require('node-forge');
  // Key material stays within this invocation's memory; assertions never print it.
  const keys = certs.generateKeyPair();
  const pem = certs.convertKeyPairToPEM(keys);
  const decoded = certs.convertKeyPairPEMToKeyPair(pem);
  assert.ok(decoded.privateKey.n.equals(keys.privateKey.n), 'PRIVATE-PEM-ROUNDTRIP');
  assert.ok(decoded.publicKey.n.equals(keys.publicKey.n), 'PUBLIC-PEM-ROUNDTRIP');
  const certificate = certs.generateSelfSignedCodeSigningCertificate({ keyPair: keys,
    validityNotBefore: new Date('2020-01-01T00:00:00Z'),
    validityNotAfter: new Date('2040-01-01T00:00:00Z'), commonName: 'Fictional Juniper Development' });
  const certificatePEM = certs.convertCertificateToCertificatePEM(certificate);
  const parsed = certs.convertCertificatePEMToCertificate(certificatePEM);
  certs.validateSelfSignedCertificate(parsed, decoded);
  assert.equal(parsed.getExtension('keyUsage').digitalSignature, true);
  assert.equal(parsed.getExtension('extKeyUsage').codeSigning, true);
  const manifest = JSON.stringify({ name: 'Juniper Journal', description: 'ordinary café notes' });
  const signed = certs.signBufferRSASHA256AndVerify(decoded.privateKey, parsed, Buffer.from(manifest));
  assert.equal(verify('sha256', Buffer.from(manifest), pem.publicKeyPEM, Buffer.from(signed, 'base64')), true);
  const csr = certs.generateCSR(keys, 'Fictional Juniper Development');
  csr.setSubject([{ name: 'commonName', value: 'Fictional Juniper Development' },
    { name: 'organizationName', value: 'Juniper Examples' }, { name: 'organizationalUnitName', value: 'Ordinary Testing' }]);
  csr.sign(keys.privateKey, forge.md.sha256.create());
  const parsedCSR = certs.convertCSRPEMToCSR(certs.convertCSRToCSRPEM(csr));
  assert.equal(parsedCSR.verify(), true);
  const project = '00000000-0000-4000-8000-000000000015';
  const development = certs.generateDevelopmentCertificateFromCSR(keys.privateKey, certificate,
    parsedCSR, project, '@fictional/juniper');
  assert.equal(certificate.verify(development), true);
  for (const [name, expected] of [['CN', 'Fictional Juniper Development'], ['O', 'Juniper Examples'], ['OU', 'Ordinary Testing']]) {
    assert.equal(development.subject.getField(name).value, expected);
  }
  assert.equal(development.getExtension({ id: certs.expoProjectInformationOID }).value, `${project},@fictional/juniper`);
  const filename = path.join(expo.directory, 'build/src/utils/codesigning.js');
  const actualRequire = createRequire(filename);
  let externalCalls = 0;
  // Run the actual installed caller with only account, path and online ports isolated.
  const isolatedRequire = name => {
    if (name === './env') return { env: { EXPO_OFFLINE: true } };
    if (name === '../api/user/UserSettings') return { getExpoHomeDirectory: () => directory };
    if (name.startsWith('../api/')) return new Proxy({}, { get() { externalCalls++; throw new Error('UNEXPECTED-ACCOUNT-OR-NETWORK-CALL'); } });
    if (name === '../log') return { warn() {}, log() {} };
    return actualRequire(name);
  };
  const module = { exports: {} };
  vm.compileFunction(fs.readFileSync(filename, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename })(module.exports, isolatedRequire, module, filename, path.dirname(filename));
  const caller = module.exports;
  const actualSignature = caller.signManifestString(manifest, { privateKey: pem.privateKeyPEM, certificateForPrivateKey: certificatePEM });
  assert.equal(verify('sha256', Buffer.from(manifest), pem.publicKeyPEM, Buffer.from(actualSignature, 'base64')), true);
  assert.equal(await caller.getCodeSigningInfoAsync({}, undefined, undefined), null);
  assert.equal(await caller.getCodeSigningInfoAsync({ extra: { eas: { projectId: project } } }, 'keyid="expo-root"', undefined), null);
  assert.equal(externalCalls, 0, 'ACCOUNT-NETWORK-PORTS-UNUSED');
  assert.ok(caller.getDevelopmentCodeSigningDirectory().startsWith(directory + path.sep));
});
