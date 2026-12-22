export default ({ send, rand }) => { let t = 1; return { tick(dt) { if ((t -= dt) < 0) { t = 0.12 + rand(10) / 100; send({ tap: 1 }); } } }; };
