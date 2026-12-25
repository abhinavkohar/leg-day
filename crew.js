// crew.js: twelve trained creatures to beat, the daily subjects, and names for newborns.

// Each code holds a drawing and its brain. The distance is what that brain runs on flat ground in ten seconds.
const CREW = [
  { name: 'Terry', what: 'table', far: 3.44, code: 'a7gHYgcAVHkSd8ugTJN0lnhfZXajXkaRmBZBjInLhk1RuUjBbXWovCoUtKhGQ3a_fLk9d6PqlYbynOmkdDaKZAsonqr0.4QA.AAA-gC.HgFFUX.2YD4sV/Terry' },
  { name: 'Craig', what: 'crab', far: 7.10, code: 'a7syYptNfrUGNgR-g5xkxIdLqrR7RrlDiQpYS7Yopiy6hlxglFojhmiuq7PrimX-ece1lRg4b_jXpdX0dAY5bCcgS0fQ.yB8.1LC0LdxT2s0KnEXgsdaEbT8RO0ALLpJTPJS0LSaPCDURyaZphBnnZttJ7xiQ0So1LE.PD0D9CAGk.WsUQuf.nMbtuf.vL56VH-Oi.LqYAJNBgA.yyX-hL8YB/Craig' },
  { name: 'Barry', what: 'banana', far: 8.76, code: 'a7dIXEnYnCRAkadhpwf8ZNg8g3bXdUqKYWYUcnZ2Z5fxVjnks6cqdlVaTIRbapm0ibkFomn0Z9zdgRarb25oRkw6gmhs.4TI.AAkCSpM0hctdtNR5UV-jB8SjwTThLZTqdGAAAAk/Barry' },
  { name: 'Steve', what: 'star', far: 9.76, code: 'a7aZo6XBgAd7WpVrcFXQUNbjODNkjZYAWfM8rWotQ8PhDUePgUyJeTazND8xOAb_mIIFztXNioVRngj3xMsQg2f7iIfZ.fRk.fQAm6y-i3r0mzfjfVvLPjS0mAC3XqyfQA/Steve' },
  { name: 'Doug', what: 'dog', far: 11.11, code: 'a7upb_Zoq5i1ncZWPLgcsoaIehhCnhqv1xh_NHiPVkZSatXFgUclmIeVYH5tnvjNmupTqoU8hbzIvkUGZXydr-kThCmU.4Qz.Jx9qZxrTqJrxKKA.OL3L2N.UjyVuN.hjvgOM.ojmqmL.9hh75y5qA26Jw6HuJ-sBvqhdp5IqQ0rggtgRwAF2AB7YU9Il-I5-RN9Zi.5oK-hP.JqKAAj/Doug' },
  { name: 'Spencer', what: 'spider', far: 12.37, code: 'a7Vxg-YmvUgajFY3dYe4fwcon0X5ydb1f8XPacXVkzWRkeSnZuRHS_jfp9XNmnr6YCkpzCf5f5n4U_ddo4NhXwdBcsen.yBk.tSJsqhqy2kLTgDZX7OUq_SSrRCVRB9SZmUxTcA8gQ6oBMq5espztSL.TZnFoAAGC.VapMx_L8CMmN.pKuxiAx8DxOM.qBm44B5yF-mE/Spencer' },
  { name: 'Brenda', what: 'brick', far: 13.50, code: 'a7pWZaoZiqTeZ0tMrJgcljyoiOjdTCazc5mJlRf1nmk1kYxFk8a8jTeXciW_YXOezooWfofcoiOndnffcNpMkIjxcPoi.3g4.AYHPgNu4A-IG-j-AECAQK/Brenda' },
  { name: 'Nigel', what: 'noodle', far: 15.11, code: 'a7fvzgdmRieKlpVtwAkBtLVEa5Lxdwfbgah6p9hvUxWKZ_gnlCScd_ilh8XQfWV6WXgPqDWAXybdknjXe-s1rxmOhjwe.yAA.ABXIIWQQLYhBgpiow2w4A5IL-hB/Nigel' },
  { name: 'Harriet', what: 'horse', far: 17.10, code: 'a7hEoed616VjeQVznYnHRLWnevpiJ2bRdOWBhMmPfUjRw9TvrcwuiOL0R0kxkqqQQ9oBbU1Asdbil-QHnAcsYBc5ftuI.4QA.IyZXalm6lnUYIUaIid.LccIng.RsbTni.eUbcvi.k8coHg.nCzrpWxwA-g8.IKlAEb/Harriet' },
  { name: 'Gerald', what: 'giraffe', far: 19.67, code: 'a7usY4QaWwPNdRQ8YWbpd4jTb9XsU4jZW9gAikZVkMjZsdv_fXZKxwpUQsfGfPiSaNg9VYOWfUaatLqygGlRgAiqn1ge.lgA.AD5Nj2aDradKAFOAb3.C9NCPy.JdMKvw.RtJQ3v.X1KY_0.ZT4hQAq4U/Gerald' },
  { name: 'Carl', what: 'coffee cup', far: 27.03, code: 'a7qWdgf1k91ymNrpU9NygInMxf1ypclgqbjIaZPWdmkNo5Vxb8SgkZueagRXrPcWcsmOaUR9T6bSY3gyeBkfjkkvc-tG.shH.AAED6iI_cXPVnHbvgJfAAP4LA4I.xZZ4Jv7iJ-S697v6ce2s1yNDq1F/Carl' },
  { name: 'Bob', what: 'ball', far: 34.14, code: 'a7UUiam2p7j2qKNSZPRweYkOzePIhnZGSGryxaeieCmgAKfQilikaUR71TOtS6gvlzpqdwj_o3e6Ount1rezndrnaht3.spH.-b69FE4-Hym-qfkhX0X_uPXSH-jC1lAEdALSC6LIRNPofYYFhwAq4Sy445Rw9K0-b-/Bob' }
];

// One subject a day, the same for everybody
const SUBJECTS = ['a shoe', 'a toaster', 'a fish', 'a ladder', 'a slice of pizza', 'an octopus', 'a chair', 'a cactus', 'a car', 'a duck', 'a guitar', 'an umbrella', 'a snail', 'a hammer', 'a hot dog', 'a teapot', 'a robot', 'a cloud', 'a key', 'a pineapple', 'a pair of scissors', 'a chicken', 'a lamp', 'a cow', 'a rocket', 'a sock', 'a dinosaur', 'a bicycle', 'a spoon', 'a shark', 'a house', 'a mushroom', 'an elephant', 'a wheelbarrow', 'a stalk of broccoli', 'a couch', 'a penguin', 'a paper clip', 'a pig', 'an ice cream cone', 'a tree', 'a flamingo', 'a shopping cart', 'a cat', 'a candle', 'a turtle', 'a piano', 'an ant', 'a mop', 'a frog', 'a skateboard', 'a carrot', 'a camel', 'your initials', 'a kangaroo', 'a boat', 'a whale', 'a sandwich', 'a swan', 'a T-shirt'];
const FEASTS = { '01-01': 'a barbell', '02-14': 'a heart', '03-14': 'a slice of pie', '10-31': 'a pumpkin', '12-24': 'a reindeer', '12-25': 'a snowman', '12-31': 'a party hat' };

const NAMES = ['Waffles', 'Noodles', 'Biscuit', 'Pickles', 'Turbo', 'Pudding', 'Wobbles', 'Gizmo', 'Beans', 'Moose', 'Sprout', 'Nugget', 'Captain Knees', 'Dumpling', 'Zippy', 'Meatball', 'Tater', 'Jellybean', 'Sir Trots', 'Muffin', 'Rocket', 'Clover', 'Bubbles', 'Radish', 'Pancake', 'Crouton', 'Pretzel', 'Tofu', 'Mango', 'Samosa', 'Taco', 'Mochi', 'Peanut', 'Turnip'];
if (typeof module !== 'undefined') module.exports = { CREW, SUBJECTS, FEASTS, NAMES };
